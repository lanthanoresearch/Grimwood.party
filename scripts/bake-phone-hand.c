/* Ray-marches the old phone and the hand that holds it (src/js/96h-phone.js draws the result over the night).
   One signed distance scene, lit by the phone's own amber screen, a cold sky light and a little fill, so the fingers
   have real roundness, contact shadows and the screen's light on them.
   Units are the phone art's own: x right, y DOWN, z toward the eye; the handset is 232 x 540 (45 mm across: 5.15 to a mm).
   Built and run by scripts/bake-phone-hand.py:  phone-hand <scale> <samples> <y0> <y1> <print.gray> <out.raw>
   Output: float32 RGBA RGB per pixel, linear: what does not depend on the skin (premultiplied) + coverage, then the
   light on the skin (times the player's skin colour at run time). */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v3(float x, float y, float z) { V r = {x, y, z}; return r; }
static inline V add(V a, V b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v3(a.x * k, a.y * k, a.z * k); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1.f / (len(a) + 1e-9f)); }
static inline V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float ss(float a, float b, float x) { float t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float smin(float a, float b, float k) { float h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * k * .25f; }
static float hash(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u * 3u + 1274126177u * (unsigned)z; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777215.f; }
static float noise(V p) { int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float fx = p.x - x, fy = p.y - y, fz = p.z - z; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  float r = 0; for (int i = 0; i < 8; i++) r += hash(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2)) * ((i & 1) ? fx : 1 - fx) * ((i & 2) ? fy : 1 - fy) * ((i & 4) ? fz : 1 - fz); return r; }
static float fbm(V p) { return noise(p) * .5f + noise(mul(p, 2.1f)) * .27f + noise(mul(p, 4.3f)) * .15f + noise(mul(p, 8.7f)) * .08f; }

/* ---------- the handset ---------- */
static inline float rrect(float x, float y, float cx, float cy, float hw, float hh, float r) { float a = fabsf(x - cx) - hw + r, b = fabsf(y - cy) - hh + r; return sqrtf(mx(a, 0) * mx(a, 0) + mx(b, 0) * mx(b, 0)) + mn(mx(a, b), 0) - r; }
/* a slab: a 2D outline (d) from z0 to z1 with its edge rounded by e */
static inline float slab(float d, float z, float z0, float z1, float e) { float a = d + e, b = fabsf(z - (z0 + z1) * .5f) - (z1 - z0) * .5f + e; return sqrtf(mx(a, 0) * mx(a, 0) + mx(b, 0) * mx(b, 0)) + mn(mx(a, b), 0) - e; }
enum { SHELL = 1, GLASS, KEY, PAD, HOLE, LED, SKIN, NAIL };
#define TH 92.f
static float keyOut(float x, float y) {   /* outline of the nearest rubber key (2D) */
  float d = 1e9f;
  if (y > 344) { float c = cl(roundf((x - 56) / 60), 0, 2), r = cl(roundf((y - 377.5f) / 34), 0, 3); d = rrect(x, y, 56 + c * 60, 377.5f + r * 34, 26, 13.5f, 12); }
  d = mn(d, mn(rrect(x, y, 49, 325, 25, 11, 10.5f), rrect(x, y, 183, 325, 25, 11, 10.5f)));          /* call, end */
  float sx = fabsf(x - 116);                                                                             /* the two soft keys lean toward the pad */
  d = mn(d, rrect(sx, y + (sx - 66) * .1f, 66, 295, 24, 10, 8));
  return d;
}
static float phoneD(V p, int *m) {
  float o = rrect(p.x, p.y, 116, 270, 116, 270, 38), d = slab(o, p.z, -TH, 0, 13);
  if (p.z > -24) {
    /* the seam between the front and the back shell is below; the glass sits in a shallow well */
    float g = rrect(p.x, p.y, 116, 154, 96, 108, 14);
    d = mx(d, -slab(g, p.z, -3.2f, 40, 1.2f)); *m = SHELL;
    float gl = slab(g + .8f, p.z, -20, -2.2f, .8f); if (gl < d) { d = gl; *m = GLASS; }
    float k = keyOut(p.x, p.y);
    if (k < 30) { d = mx(d, -slab(k - 1.6f, p.z, -6, 40, 1)); /* each key in its own hole, domed */
      float top = 4.6f - .035f * mx(0, k + 12) * mx(0, k + 12), kd = slab(k, p.z, -20, top, 3.2f); if (kd < d) { d = kd; *m = KEY; } }
    float r = hypotf(p.x - 116, p.y - 318);
    if (r < 60) { d = mx(d, -slab(r - 34.5f, p.z, -6, 40, 1)); float ring = slab(r - 33, p.z, -20, 6.5f - .09f * mx(0, 22 - fabsf(r - 23)) , 3), mid = slab(r - 13.5f, p.z, -20, 4.8f, 2.5f);
      ring = mx(ring, -(slab(r - 15, p.z, -2, 40, 1))); if (ring < d) { d = ring; *m = PAD; } if (mid < d) { d = mid; *m = KEY; } }
    /* the earpiece slot and its holes, the little light */
    float s = rrect(p.x, p.y, 116, 29.5f, 28, 3.5f, 3.5f); d = mx(d, -slab(s, p.z, -3, 40, .8f));
    float h = hypotf(p.x - (96 + 8 * cl(roundf((p.x - 96) / 8), 0, 5)), p.y - 29.5f) - 1.5f; if (s < 0 && -slab(h, p.z, -9, 40, .4f) > d) { d = -slab(h, p.z, -9, 40, .4f); *m = HOLE; }
    float l = hypotf(p.x - 190, p.y - 30); d = mx(d, -slab(l - 3.4f, p.z, -2.6f, 40, .8f)); float le = sqrtf(l * l + (p.z + 3.6f) * (p.z + 3.6f)) - 3; if (le < d) { d = le; *m = LED; }
  } else *m = SHELL;
  /* the seam round its side, and the stub of the aerial */
  d = mx(d, -(mx(fabsf(p.z + 40) - 1.1f, -(o + 2.2f))));
  { V a = sub(p, v3(177, 6, -50)); float t = cl(-a.y / 26, 0, 1); float w = sqrtf(a.x * a.x * .55f + mx(0, 0) + (a.y + t * 26) * (a.y + t * 26) + a.z * a.z) - 17 - 1.f * ss(.2f, .0f, fabsf(fmodf(t * 5 + 10, 1.f) - .5f)); w *= .8f; if (w < d) { d = w; *m = SHELL; } }
  return d;
}

/* ---------- the hand ---------- */
/* a tapered capsule; t is how far along */
static inline float cone(V p, V a, V b, float ra, float rb, float *t) { V pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1); *t = h; return len(sub(pa, mul(ba, h))) - mixf(ra, rb, h); }
typedef struct { V a, b, c, d; float ra, rb, rc, rd; V n; float nw, nl; } Fin;   /* joints from the palm to the tip; n: which way the nail looks at the tip; the nail's half width and length */
static Fin F[5] = {
  /* index, middle, ring, little: behind the phone, round its left edge, the pad of the tip on the front */
  {{150, 372, -150}, {4, 334, -132}, {-37, 333, -32}, {15, 340, 21}, 39, 35, 31, 25, {-.62f, -.22f, .75f}, 17, 30},
  {{160, 420, -150}, {2, 397, -134}, {-39, 397, -32}, {22, 402, 22}, 40, 36, 32, 26, {-.62f, -.16f, .76f}, 18, 31},
  {{160, 466, -148}, {6, 459, -130}, {-35, 460, -32}, {15, 464, 21}, 38, 34, 30, 24.5f, {-.62f, -.08f, .77f}, 17, 29},
  {{160, 510, -140}, {16, 513, -120}, {-28, 516, -30}, {4, 519, 16}, 34, 29, 26, 21, {-.64f, .02f, .76f}, 14, 24},
  /* the thumb: from the heel of the hand past the right edge, its pad on the keys */
  {{338, 640, -78}, {314, 522, -6}, {254, 417, 44}, {197, 335, 31}, 78, 50, 37.5f, 31, {.3f, -.38f, .87f}, 22, 38}};
static float ND;   /* how deep in the nail (negative inside) at the last evaluation of the nearest finger */
static float NU, CR;   /* along the nail 0..1 from its root to its edge; how near a joint (0..1) */
static int fine = 1;
static float finger(const Fin *f, int i, V p, float *nd, float *nu, float *cr) {
  float t0, t1, t2, d0 = cone(p, f->a, f->b, f->ra, f->rb, &t0), d1 = cone(p, f->b, f->c, f->rb, f->rc, &t1), d2 = cone(p, f->c, f->d, f->rc, f->rd, &t2);
  float d = smin(smin(d0, d1, 14), d2, 14); *nd = 99; *nu = 0; *cr = 0;
  if (d > 30) return d;
  /* the pad of the tip: fuller on the underside */
  V u = norm(sub(f->d, f->c)), n = f->n; n = norm(sub(n, mul(u, dot(n, u)))); V s = cross(u, n);
  V tip = sub(p, f->d); float q = len(v3(dot(tip, u) * .82f, dot(tip, s) * .96f, 0));
  { V c = sub(tip, add(mul(n, -f->rd * .16f), mul(u, -f->rd * .5f))); float e = len(v3(dot(c, u) / 1.25f, dot(c, s), dot(c, n))) - f->rd * .98f; d = smin(d, e, 12); }
  /* a joint is a touch wider than the bones each side of it */
  { V c = sub(p, f->c); float w = len(c) - f->rc * 1.045f; d = smin(d, w, 16); }
  (void)q;
  float a = dot(tip, u), b = dot(tip, s), c = dot(tip, n);
  if (fine && d < 8) {
    /* folds over the last joint, on the back of the finger */
    V r = sub(p, f->c); float ju = dot(r, u) + f->rc * .25f, back = ss(-.1f, .7f, dot(norm(r), norm(add(n, mul(u, -.2f))))), js = dot(r, s);
    float wob = 2.6f * noise(v3(js * .07f + i * 7, i * 3.1f, 1)) + js * js * .004f, z = ju + wob;
    float env = expf(-z * z / (i == 4 ? 210.f : 120.f)), w = powf(.5f + .5f * cosf(z * (i == 4 ? .62f : .78f)), 3);
    d += back * env * (w * 1.7f - .5f) * (i == 4 ? .5f * ss(.3f, .65f, noise(v3(js * .06f, z * .1f, 8))) + .12f : 1); *cr = back * expf(-z * z / 300.f);
    /* the crease where the pad begins, seen from the side */
    { float v = dot(r, u) - 5; float side = ss(.2f, .8f, dot(norm(r), mul(n, -1))); d += side * 1.6f * expf(-v * v / 9); }
    /* skin: fine crossing lines and pores (the renderer adds the finest as a bump) */
    d += .28f * (fbm(mul(p, .22f)) - .5f);
    /* the nail: a plate set in the back of the tip, its fold round it, its edge a little past the flesh */
    if (c > 0) { float L = f->nl, mid = f->rd * .72f - L * .5f, m = rrect(b, a, 0, mid, f->nw, L * .5f, f->nw * .62f), un = (a - (mid - L * .5f)) / L;
      m = mixf(m, rrect(b, a, 0, mid, f->nw, L * .5f, f->nw * .8f), ss(.4f, 1, un));
      *nd = m; *nu = un;
      float lift = -m > 0 ? 1 : 0; float plate = .9f * ss(0, -3, m) ; (void)lift;
      d += -plate + 1.f * expf(-m * m / 2.4f) * ss(1.1f, .75f, un) - 1.7f * expf(-(m - 4) * (m - 4) / 14) * ss(1.f, .6f, un) * (m > 0 ? 1 : .3f);
      /* faint ridges along the plate */ if (m < -1) d += .014f * sinf(b * 2.1f + 2 * noise(v3(b * .3f, 3, i))); }
  }
  return d;
}
static float handD(V p, int *m) {
  float d = 1e9f; ND = 99; NU = 0; CR = 0;
  for (int i = 0; i < 5; i++) { float a, b, c, e = finger(&F[i], i, p, &a, &b, &c); if (e < d + 6) { if (e < d) { ND = a; NU = b; CR = c; } d = smin(d, e, i == 4 ? 26 : 5); } }
  /* the palm behind the phone and the heel of the hand, the wrist going down */
  float t, q = cone(p, v3(292, 560, -120), v3(330, 800, -130), 92, 96, &t); d = smin(d, q, 60);
  q = cone(p, v3(170, 440, -190), v3(280, 560, -150), 70, 88, &t); d = smin(d, q, 40);
  /* folds at the root of the thumb where it bends round the phone */
  if (fine && p.x > 226 && p.y > 440 && d < 8) { V a = sub(p, v3(262, 500, 30)); float s = dot(a, norm(v3(.86f, -.5f, 0))), w = dot(a, norm(v3(.5f, .86f, 0))) + 8 * noise(v3(s * .05f, 1, 9)); (void)s;
    float bk = ss(.25f, .6f, noise(v3(s * .045f, w * .06f, 4))); d += (.9f * expf(-(w - 12) * (w - 12) / 14) * ss(40, 5, fabsf(s)) + .6f * expf(-(w - 36) * (w - 36) / 16) * ss(34, 5, fabsf(s))) * bk; }
  *m = ND < 0 ? NAIL : SKIN; return d;
}
static int noHand, noPhone;
static float scene(V p, int *m) { int a = 0, b = 0; float x = noPhone ? 1e9f : phoneD(p, &a), y = noHand ? 1e9f : handD(p, &b); if (x < y) { *m = a; return x; } *m = b; return y; }

/* ---------- light ---------- */
static unsigned rs = 1; static float rnd(void) { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return (rs & 0xffffff) / 16777216.f; }
static float shadow_(V p, V l, float mxd, float k) { float r = 1, t = 2.5f; int m; for (int i = 0; i < 38 && t < mxd; i++) { float d = scene(add(p, mul(l, t)), &m); if (d < .05f) return 0; r = mn(r, k * d / t); t += cl(d * .9f, 1.5f, 40); } return cl(r, 0, 1); }
static float shadow(V p, V l, float mxd, float k) { fine = 0; float r = shadow_(p, l, mxd, k); fine = 1; return r; }   /* the skin's folds are too small to cast shadows: much quicker without */
static float occl(V p, V n) { fine = 0; float o = 0, w = 1; int m; for (int i = 1; i <= 5; i++) { float h = i * i * 1.9f; o += (h - scene(add(p, mul(n, h)), &m)) * w / h; w *= .72f; } fine = 1; return cl(1 - o * .42f, 0, 1); }
static float ggx(V n, V v, V l, float r, float f0) { V h = norm(add(v, l)); float nl = dot(n, l), nv = mx(dot(n, v), .05f); if (nl <= 0) return 0; float nh = mx(dot(n, h), 0), a = r * r, a2 = a * a, dn = nh * nh * (a2 - 1) + 1, D = a2 / (3.14159f * dn * dn), k = (r + 1) * (r + 1) / 8, G = 1 / ((nl * (1 - k) + k) * (nv * (1 - k) + k)), fr = f0 + (1 - f0) * powf(1 - mx(dot(h, v), 0), 5); return D * G * fr * .25f * nl; }
/* what a shiny surface sees: a dim cold sky, brighter in a band up and to the left (a gap in the trees), dark woods below */
static V sky(V r) { float up = -r.y, b = ss(-.1f, .7f, up * .8f - r.x * .55f + r.z * .1f), band = expf(-powf((up * .7f - r.x * .7f - .42f) / .16f, 2)); V c = v3(.012f, .016f, .02f); c = add(c, mul(v3(.15f, .175f, .195f), b)); return add(c, mul(v3(.31f, .36f, .40f), band * 1.6f)); }
static unsigned char *prt; static int PW, PH_, PS;   /* the printing on the keys, PS pixels to a unit, from (0,0) */
static float print_(float x, float y) { x = x * PS - .5f; y = y * PS - .5f; int i = floorf(x), j = floorf(y); if (i < 0 || j < 0 || i >= PW - 1 || j >= PH_ - 1) return 0; float a = x - i, b = y - j; unsigned char *q = prt + j * PW + i; return ((q[0] * (1 - a) + q[1] * a) * (1 - b) + (q[PW] * (1 - a) + q[PW + 1] * a) * b) / 255.f; }

static int trace(V o, V dir, V *hit, int *m) { float t = 1330; for (int i = 0; i < 150; i++) { V p = add(o, mul(dir, t)); float d = scene(p, m); if (d < .03f) { *hit = p; return 1; } t += d * .8f; if (t > 1950) return 0; } return 0; }
static const V LCDC = {1.f, .75f, .43f};
static void shade(V p, int m, V v, float *base, float *skin) {
  float e = m >= SKIN ? .5f : .3f; int q; V n;
  { float d = scene(p, &q); V g = v3(scene(add(p, v3(e, 0, 0)), &q) - d, scene(add(p, v3(0, e, 0)), &q) - d, scene(add(p, v3(0, 0, e)), &q) - d); n = norm(g); scene(p, &q); }
  float nd = ND, nu = NU, cr = CR; V ng = n;
  int sk = m >= SKIN;
  /* the finest grain is a bump */
  { float am = m == NAIL ? .03f : sk ? .16f : m == GLASS ? .004f : m == KEY || m == PAD ? .06f : .13f, fr = sk ? .95f : 1.5f; V a = mul(p, fr);
    float x = noise(a), gx = noise(add(a, v3(.4f, 0, 0))) - x, gy = noise(add(a, v3(0, .4f, 0))) - x, gz = noise(add(a, v3(0, 0, .4f))) - x; n = norm(sub(n, mul(v3(gx, gy, gz), am * 2.2f))); }
  float ao = occl(p, ng);
  /* material */
  V alb = v3(0, 0, 0); float ro = .5f, f0 = .04f; float ns = fbm(mul(p, .06f)), ng2 = noise(mul(p, .9f));
  if (m == SHELL) {
    alb = mul(v3(.046f, .049f, .051f), .75f + .6f * ng2 * ns * 2); ro = .43f + .2f * ns;
    float o = rrect(p.x, p.y, 116, 270, 116, 270, 38);
    /* worn edges: the graphite paint rubbed through to pale plastic, more at the corners it is dropped on */
    float edge = expf(-powf((o + 4) / 3.2f, 2)) * ss(-14, -3, p.z), wear = ss(.6f, .74f, .55f * fbm(v3(p.x * .11f + 3, p.y * .11f, 2)) + .55f * fbm(v3(p.x * .025f + 3, p.y * .025f, 5)) + .1f * ss(300, 0, hypotf(p.x, p.y - 10)) + .08f * ng2);
    float w = edge * wear; alb = add(mul(alb, 1 - w), mul(v3(.17f, .175f, .17f), w)); ro += w * .15f;
    /* scratches */
    static const float S[][5] = {{8, 128, 19, 108, .6f}, {206, 296, 216, 322, .7f}, {150, 20, 178, 13, .8f}, {38, 17, 62, 11, .5f}, {12, 330, 8, 356, .5f}, {196, 450, 206, 474, .5f}, {60, 272, 78, 268, .5f}, {166, 280, 190, 274, .7f}, {212, 60, 218, 118, .5f}, {70, 38, 86, 43, .5f}, {22, 250, 13, 284, .7f}};
    for (unsigned i = 0; i < sizeof S / sizeof *S; i++) { float bx = S[i][2] - S[i][0], by = S[i][3] - S[i][1], px = p.x - S[i][0], py = p.y - S[i][1], h = cl((px * bx + py * by) / (bx * bx + by * by), 0, 1), d = hypotf(px - bx * h, py - by * h) + .5f * (noise(v3(p.x * .5f, p.y * .5f, i)) - .5f); float k = ss(.75f, .15f, d) * S[i][4] * ss(0, .15f, h) * ss(1, .7f, h) * (p.z > -8); alb = add(alb, mul(v3(.13f, .135f, .13f), k)); }
    /* grease and dust in the corners */
    float dust = ss(.9f, .3f, ao) * ss(.35f, .6f, ns); alb = add(mul(alb, 1 - .4f * dust), mul(v3(.07f, .06f, .045f), .4f * dust));
    alb = add(alb, mul(v3(.17f, .175f, .17f), .55f * (p.z > -4 ? print_(p.x, p.y) : 0)));
  } else if (m == KEY || m == PAD) {
    alb = m == PAD ? v3(.052f, .056f, .058f) : v3(.060f, .063f, .064f); alb = mul(alb, .85f + .3f * ns); ro = .5f - .12f * ss(.45f, .6f, ns);
    if (p.z > 0) { float t = print_(p.x, p.y); int cg = p.y > 312 && p.y < 338 && p.x < 80, rd = p.y > 312 && p.y < 338 && p.x > 152; V ink = cg ? v3(.10f, .30f, .09f) : rd ? v3(.42f, .09f, .05f) : v3(.42f, .40f, .35f); alb = add(mul(alb, 1 - t), mul(ink, t)); }
  } else if (m == GLASS) { alb = v3(.003f, .003f, .0035f); ro = .1f + .1f * ss(.45f, .7f, ns); f0 = .045f; }
  else if (m == HOLE) alb = v3(.002f, .002f, .002f);
  else if (m == LED) { alb = v3(.03f, .01f, .004f); ro = .15f; }
  /* skin: redder at the knuckles and the tips, blotchy; the nail is its own pale thing over it */
  V st = v3(1, 1, 1); float nailK = 0;
  if (sk) {
    ro = .46f + .1f * ng2 - .05f * ns; f0 = .035f;
    float red = cl(.55f * cr + .35f * ss(.45f, .7f, ns), 0, 1); for (int i = 0; i < 5; i++) red = mx(red, .4f * expf(-dot(sub(p, F[i].d), sub(p, F[i].d)) / (F[i].rd * F[i].rd * 1.8f)));
    st = v3(1.02f + .06f * red, 1 - .13f * red, 1 - .16f * red); st = mul(st, .9f + .2f * ns);
    if (nd > 0 && nd < 5) st = mul(st, mixf(.88f, 1.03f, ss(0, 4, nd)));
    if (m == NAIL) { nailK = ss(0, -1.2f, nd); ro = mixf(ro, .27f, nailK); f0 = .05f; }
  }
  /* the screen: samples over it, each with its own shadow */
  V dif = v3(0, 0, 0), sp = v3(0, 0, 0); V red_ = v3(0, 0, 0);
  if (!(m == GLASS)) { int N = 4; for (int i = 0; i < N; i++) { V l = sub(v3(30 + 172 * ((i & 1) + rnd()) * .5f, 58 + 192 * ((i >> 1) + rnd()) * .5f, .5f), p); float r2 = dot(l, l); l = mul(l, 1 / sqrtf(r2)); float cs = mx(-l.z, 0) * .78f + .22f * (l.z < .25f); if (cs <= 0) continue;   /* light also spills from the glass edge */
      float w = cs * 172 * 192 / N / (r2 + 1700) * 4.6f, nl = dot(n, l), sh = shadow(add(p, mul(ng, .8f)), l, sqrtf(r2) - 6, 9);
      float a = mx(nl, 0) * sh; dif = add(dif, mul(LCDC, a * w)); if (sk) red_ = add(red_, mul(LCDC, w * (mx((nl + .42f) / 1.42f, 0) * mixf(sh, 1, .22f) - a)));
      sp = add(sp, mul(LCDC, ggx(n, v, l, mx(ro, .34f), f0) * sh * w * 3.1f)); } }
  /* the cold sky, up and to the left and behind you */
  { V l = norm(v3(-.55f + .16f * (rnd() - .5f), -.72f + .16f * (rnd() - .5f), .62f)); float nl = dot(n, l), sh = shadow(add(p, mul(ng, .8f)), l, 420, 7); V c = mul(v3(.54f, .62f, .72f), .42f);
    float a = mx(nl, 0) * sh; dif = add(dif, mul(c, a)); if (sk) red_ = add(red_, mul(c, (mx((nl + .4f) / 1.4f, 0) * mixf(sh, 1, .2f) - a))); sp = add(sp, mul(c, ggx(n, v, l, ro, f0) * sh * 3.1f)); }
  /* what is all round: sky above, the ground below, and the screen's light back off your coat and face */
  { V amb = add(mul(v3(.085f, .10f, .12f), .5f - .5f * n.y), mul(v3(.105f, .072f, .042f), mx(n.z, 0) * .8f)); dif = add(dif, mul(amb, ao * ao)); }
  if (m == GLASS || m == KEY || m == PAD || m == SHELL || m == LED || m == NAIL) { V r = sub(mul(n, 2 * dot(n, v)), v); float fr = f0 + (1 - f0) * powf(1 - mx(dot(n, v), 0), 5); float g = m == GLASS ? 1 : (1 - ro) * (1 - ro) * 1.6f; int qq; V rp = add(p, mul(ng, 1.f)); float vis = m == GLASS ? shadow(rp, r, 300, 24) : ao; sp = add(sp, mul(sky(r), fr * g * vis * (m == GLASS ? .8f : 1))); (void)qq; }
  if (sk) {   /* light that goes in and comes out redder, at the edge of every shadow */
    V L = v3(dif.x + red_.x * .72f, dif.y + red_.y * .36f, dif.z + red_.z * .24f); L = v3(L.x * st.x, L.y * st.y, L.z * st.z);
    float edge = ss(.86f, .95f, nu), lun = ss(.2f, .05f, nu) * .35f; V nc = v3(.40f, .24f, .20f); nc = v3(mixf(nc.x, .50f, mx(edge, lun)), mixf(nc.y, .44f, mx(edge, lun)), mixf(nc.z, .36f, mx(edge, lun)));
    float own = nailK * mixf(.40f, .8f, edge); base[0] = L.x * nc.x * own + sp.x; base[1] = L.y * nc.y * own + sp.y; base[2] = L.z * nc.z * own + sp.z; float k = 1 - own; skin[0] = L.x * k; skin[1] = L.y * k; skin[2] = L.z * k;
  } else { base[0] = dif.x * alb.x + sp.x; base[1] = dif.y * alb.y + sp.y; base[2] = dif.z * alb.z + sp.z; skin[0] = skin[1] = skin[2] = 0; }
}
int main(int c, char **a) {
  noHand = getenv("HAND") == 0; float S = atof(a[1]); int spp = atoi(a[2]), y0 = atoi(a[3]), y1 = atoi(a[4]); FILE *f = fopen(a[5], "rb"); if (fscanf(f, "%d %d %d", &PW, &PH_, &PS) != 3) return 1; fgetc(f); prt = malloc(PW * PH_); if (fread(prt, 1, PW * PH_, f) != (size_t)(PW * PH_)) return 1; fclose(f);
  int W = roundf(488 * S), H = roundf(568 * S)   /* the picture: x -84..404, y -24..544 (.phv in social3-phone.css) */; if (y1 > H) y1 = H; float *o = calloc((size_t)W * (y1 - y0) * 7, 4); V eye = v3(116, 230, 1500); int g = ceilf(sqrtf(spp));
  for (int y = y0; y < y1; y++) for (int x = 0; x < W; x++) { float *q = o + ((size_t)(y - y0) * W + x) * 7; rs = (unsigned)(x * 7919 + y * 104729 + 13) | 1; for (int k = 0; k < 6; k++) rnd();
    for (int s = 0; s < spp; s++) { float px = (x + ((s % g) + rnd()) / g) / S - 84, py = (y + ((s / g) + rnd()) / ((spp + g - 1) / g)) / S - 24; V d = norm(sub(v3(px, py, 0), eye)), h; int m; if (!trace(eye, d, &h, &m)) continue; float b[3], k[3]; shade(h, m, mul(d, -1), b, k); for (int j = 0; j < 3; j++) { q[j] += mn(b[j], 1.5f); q[4 + j] += k[j]; } q[3] += 1; }
    for (int j = 0; j < 7; j++) q[j] /= spp; }
  f = fopen(a[6], "wb"); fwrite(o, 4, (size_t)W * (y1 - y0) * 7, f); fclose(f); return 0; }
