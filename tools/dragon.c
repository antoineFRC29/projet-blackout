/* Sculpts the map's dragon and lights it: writes a grey picture that build-board-art.py engraves
 * like the creator's paintings.  cc -O3 -o /tmp/dragon tools/dragon.c -lpthread && /tmp/dragon out.pgm */
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { return (V){x, y, z}; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static float len(V a) { return sqrtf(dot(a, a)); }
static V nor(V a) { return mul(a, 1 / (len(a) + 1e-9f)); }
static float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float mix(float a, float b, float t) { return a + (b - a) * t; }
static float smin(float a, float b, float k) { float h = cl(.5f + .5f * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
static float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static float cone(V p, V a, V b, float ra, float rb, float *t) {
  V ba = sub(b, a), pa = sub(p, a);
  float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1);
  if (t) *t = h;
  return len(sub(pa, mul(ba, h))) - mix(ra, rb, h);
}
static float ell(V p, V c, V r) {
  V q = sub(p, c); V a = v(q.x / r.x, q.y / r.y, q.z / r.z), b = v(a.x / r.x, a.y / r.y, a.z / r.z);
  float k0 = len(a), k1 = len(b); return k0 * (k0 - 1) / (k1 + 1e-6f);
}
static float tri(V p, V a, V b, V c) {
  V ba = sub(b, a), pa = sub(p, a), cb = sub(c, b), pb = sub(p, b), ac = sub(a, c), pc = sub(p, c), n = cross(ba, ac);
#define SG(x) ((x) > 0 ? 1.f : -1.f)
  if (SG(dot(cross(ba, n), pa)) + SG(dot(cross(cb, n), pb)) + SG(dot(cross(ac, n), pc)) < 2) {
    V q = sub(mul(ba, cl(dot(ba, pa) / dot(ba, ba), 0, 1)), pa), r = sub(mul(cb, cl(dot(cb, pb) / dot(cb, cb), 0, 1)), pb), s = sub(mul(ac, cl(dot(ac, pc) / dot(ac, ac), 0, 1)), pc);
    return sqrtf(fminf(dot(q, q), fminf(dot(r, r), dot(s, s))));
  }
  return fabsf(dot(n, pa)) / len(n);
}
#define NN 25
static V N[NN]; static float NR[NN], NS[NN];
static V key[] = {{-.28f, .0f, 0}, {-.85f, -.22f, 0}, {-1.28f, -.85f, 0}, {-1.22f, -1.65f, 0}, {-.72f, -2.4f, 0}, {-.35f, -3.3f, 0}, {-.4f, -4.4f, 0}};
static float rad[] = {.38f, .4f, .46f, .56f, .74f, .95f, 1.1f};
static float cr(float a, float b, float c, float d, float t) { return .5f * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
static void setup(void) {
  for (int i = 0; i < NN; i++) {
    float u = i / (float)(NN - 1) * 5.999f; int k = (int)u; float t = u - k;
    int a = k ? k - 1 : 0, b = k, c = k + 1, d = k + 2 > 6 ? 6 : k + 2;
    N[i] = v(cr(key[a].x, key[b].x, key[c].x, key[d].x, t), cr(key[a].y, key[b].y, key[c].y, key[d].y, t), 0);
    NR[i] = cr(rad[a], rad[b], rad[c], rad[d], t);
    NS[i] = i ? NS[i - 1] + len(sub(N[i], N[i - 1])) : 0;
  }
}
/* Overlapping scales: a height for a point at (s along, a around). */
static float scales(float s, float a) {
  float best = 0;
  float row = floorf(s);
  for (int k = -1; k <= 1; k++) {
    float r = row + k, off = fmodf(fabsf(r), 2) * .5f;
    float cx = floorf(a - off + .5f) + off;
    float dx = (a - cx) * 1.05f, dy = (s - r - .2f) * .72f;
    float d = sqrtf(dx * dx + dy * dy);
    if (d < .62f) { float h = (1 - d / .62f) * .45f + .55f * cl((s - r + .5f) / 1.6f, 0, 1); if (h > best) best = h; }
  }
  return best;
}
/* mat: 0 hide, 1 horn or tooth, 2 eye, 3 mouth, 4 wing skin, 5 belly plates */
static float map(V p, int *mat, int fine) {
  int m = 0;
  V q = v(p.x, p.y, fabsf(p.z));
  /* neck */
  float dn = 1e9f, s = 0, t; int bi = 0; float bt = 0;
  for (int i = 0; i < NN - 1; i++) { float d = cone(p, N[i], N[i + 1], NR[i], NR[i + 1], &t); if (d < dn) { dn = d; bi = i; bt = t; } }
  s = mix(NS[bi], NS[bi + 1], bt);
  V tg = nor(sub(N[bi + 1], N[bi])), c = add(N[bi], mul(sub(N[bi + 1], N[bi]), bt)), side = v(-tg.y, tg.x, 0), o = sub(p, c);
  float ang = atan2f(p.z, dot(o, side)); /* 0 = throat side */
  float belly = 0;
  if (fine && dn < .3f) {
    float a = fabsf(ang);
    belly = 1 - cl((a - .72f) / .12f, 0, 1);
    float f = s * 5.2f; f -= floorf(f);
    float plate = .055f * powf(f, .6f) * (1 - cl((f - .86f) / .14f, 0, 1));
    float hide = .05f * scales(s * 7.5f, ang * 6.5f);
    dn -= mix(hide, plate, belly);
  }
  /* skull */
  float h = ell(p, v(-.02f, .02f, 0), v(.54f, .4f, .39f));
  h = smin(h, cone(p, v(.2f, .0f, 0), v(1.2f, -.13f, 0), .33f, .185f, 0), .16f);
  h = smin(h, ell(q, v(1.24f, -.04f, .1f), v(.15f, .11f, .1f)), .08f);
  h = smin(h, cone(q, v(-.12f, .26f, .24f), v(.62f, .17f, .26f), .13f, .05f, 0), .07f);
  h = smin(h, cone(q, v(.15f, -.1f, .3f), v(1.12f, -.22f, .15f), .1f, .06f, 0), .07f);
  h = smin(h, cone(q, v(-.2f, -.2f, .27f), v(.12f, -.26f, .28f), .2f, .12f, 0), .12f);
  h = smax(h, -(cone(p, v(.35f, -.42f, 0), v(1.5f, -.44f, 0), .15f, .2f, 0)), .04f);
  h = smax(h, -ell(q, v(.36f, .07f, .36f), v(.17f, .1f, .12f)), .04f);
  h = smax(h, -ell(q, v(1.33f, -.02f, .15f), v(.06f, .035f, .06f)), .03f);
  float jaw = cone(p, v(-.1f, -.32f, 0), v(1.02f, -.72f, 0), .23f, .1f, 0);
  jaw = smin(jaw, cone(q, v(-.1f, -.28f, .22f), v(.7f, -.6f, .14f), .11f, .06f, 0), .06f);
  jaw = smin(jaw, cone(p, v(1.0f, -.74f, 0), v(1.05f, -.9f, 0), .08f, .02f, 0), .05f);
  if (fine && h < .3f) {
    float w = cl((.75f - p.x) / .5f, .25f, 1);
    h -= .032f * w * scales((-p.x + 3) * 8, atan2f(p.z, p.y + .1f) * 4.5f);
    /* wrinkles over the muzzle */
    h -= .012f * cl((p.x - .55f) / .2f, 0, 1) * cl((p.y + .16f) / .1f, 0, 1) * sinf(p.x * 44 + p.y * 14);
  }
  if (fine && jaw < .3f) jaw -= .026f * scales((-p.x + 3) * 8, p.y * 9 + 20);
  float head = smin(h, jaw, .05f);
  float d = smin(head, dn, .14f);
  if (belly > .5f && dn < head) m = 5;
  float e;
  /* mouth and tongue */
  e = cone(p, v(.05f, -.36f, 0), v(.72f, -.5f, 0), .15f, .07f, 0); if (e < d) { d = e; m = 3; }
  e = fminf(cone(p, v(.5f, -.5f, 0), v(.95f, -.5f, .02f), .065f, .05f, 0), cone(p, v(.95f, -.5f, .02f), v(1.36f, -.62f, .05f), .05f, .012f, 0)); if (e < d) { d = e; m = 3; }
  /* eye */
  e = ell(q, v(.36f, .07f, .27f), v(.125f, .1f, .1f)); if (e < d) { d = e; m = 2; }
  /* teeth */
  for (int i = 0; i < 7; i++) {
    float x = .5f + i * .115f, L = (i == 5 ? .22f : i == 2 ? .17f : .11f), z = mix(.24f, .12f, i / 6.f);
    e = cone(q, v(x, -.26f - i * .004f, z), v(x + .02f, -.27f - L, z * .95f), .036f, .004f, 0); if (e < d) { d = e; m = 1; }
    if (i < 6) { float l = (i == 5 ? .2f : .1f); e = cone(q, v(x + .02f, -.5f - i * .036f, z * .72f), v(x + .03f, -.48f - i * .036f + l * .8f, z * .8f), .032f, .004f, 0); if (e < d) { d = e; m = 1; } }
  }
  /* horns */
  V H[] = {{-.2f, .28f, .2f}, {-.62f, .56f, .31f}, {-1.12f, .68f, .42f}, {-1.62f, .66f, .5f}, {-2.02f, .84f, .52f}};
  float R[] = {.17f, .14f, .105f, .065f, .008f};
  for (int i = 0; i < 4; i++) { e = cone(q, H[i], H[i + 1], R[i], R[i + 1], &t); if (fine) e -= .075f * mix(R[i], R[i + 1], t) * sinf((i + t) * 26); if (e < d) { d = e; m = 1; } }
  struct { V a, b; float r; } K[] = {{{-.3f, -.02f, .33f}, {-.86f, .08f, .62f}, .09f}, {{-.3f, -.24f, .32f}, {-.8f, -.36f, .6f}, .08f}, {{-.12f, -.42f, .22f}, {-.46f, -.72f, .38f}, .065f}, {{.3f, .24f, .24f}, {.12f, .46f, .3f}, .05f}, {{.95f, .05f, 0}, {.86f, .24f, 0}, .05f}};
  for (int i = 0; i < 5; i++) { e = cone(q, K[i].a, K[i].b, K[i].r, .006f, 0); if (e < d) { d = e; m = 1; } }
  /* crest down the neck */
  for (int i = 2; i < NN - 3; i++) {
    V g = nor(sub(N[i + 1], N[i - 1])), out = v(g.y, -g.x, 0);
    float L = .2f + .16f * sinf(i / (float)NN * 3.1f);
    V a = add(N[i], mul(out, NR[i] * .9f)), b = add(add(N[i], mul(out, NR[i] + L)), mul(g, .2f));
    e = cone(p, a, b, .095f, .006f, 0); if (e < d) { d = e; m = 1; }
  }
  /* wing, raised behind */
  V sh = v(-.75f, -3.0f, -.75f), el = v(-2.15f, -1.75f, -1.2f), wr = v(-2.3f, .35f, -1.35f);
  V F[] = {{-3.7f, .95f, -1.7f}, {-4.75f, -.35f, -1.85f}, {-4.7f, -1.85f, -1.7f}, {-3.7f, -3.0f, -1.45f}};
  e = fminf(cone(p, sh, el, .3f, .17f, 0), cone(p, el, wr, .17f, .12f, 0));
  e = smin(e, len(sub(p, wr)) - .15f, .08f);
  if (fine) e -= .02f * scales(p.y * 6 + 30, p.x * 6 + 40);
  if (e < d) { d = e; m = 0; }
  e = cone(p, wr, v(-2.15f, .85f, -1.25f), .08f, .006f, 0); if (e < d) { d = e; m = 1; }
  for (int i = 0; i < 4; i++) {
    V mid = add(mul(add(wr, F[i]), .5f), v(-.12f, .2f, .12f));
    e = fminf(cone(p, wr, mid, .085f, .06f, 0), cone(p, mid, F[i], .06f, .012f, 0)); if (e < d) { d = e; m = 0; }
    V nx = i < 3 ? F[i + 1] : v(-1.6f, -3.0f, -1.0f);
    V nm = i < 3 ? add(mul(add(wr, nx), .5f), v(-.12f, .2f, .12f)) : el;
    V sag = add(mul(add(F[i], nx), .5f), mul(sub(wr, mul(add(F[i], nx), .5f)), .24f)); sag.z -= .16f;
    V core = add(mul(add(mid, nm), .5f), v(0, 0, -.16f));
    e = fminf(tri(p, wr, mid, core), fminf(tri(p, wr, core, nm), fminf(tri(p, mid, F[i], sag), fminf(tri(p, mid, sag, core), fminf(tri(p, core, sag, nm), tri(p, nm, sag, nx))))));
    e -= .022f; if (fine) e -= .012f * sinf(len(sub(p, wr)) * 13 + i);
    if (e < d) { d = e; m = 4; }
  }
  if (mat) *mat = m;
  return d;
}
#define W 1240
#define HH 940
static float col[HH][W], dep[HH][W]; static int mt[HH][W];
static V ro, fw, rt, up;
static V normal(V p) {
  float e = .0035f;
  V k[] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}}, n = {0, 0, 0};
  for (int i = 0; i < 4; i++) n = add(n, mul(k[i], map(add(p, mul(k[i], e)), 0, 1)));
  return nor(n);
}
static int next = 0; static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;
static void *work(void *u) {
  V L = nor(v(.62f, .8f, .36f));
  for (;;) {
    pthread_mutex_lock(&mu); int y = next++; pthread_mutex_unlock(&mu);
    if (y >= HH) return 0;
    for (int x = 0; x < W; x++) {
      float sx = (x - W * .5f) / HH * 4.75f, sy = -(y - HH * .5f) / HH * 4.75f;
      V o = add(add(ro, mul(rt, sx)), mul(up, sy)); float t = 0, d = 1; int m = 0, hit = 0;
      for (int i = 0; i < 170 && t < 16; i++) { d = map(add(o, mul(fw, t)), &m, 1); if (d < .0022f) { hit = 1; break; } t += d * .66f; }
      dep[y][x] = hit ? t : 99; mt[y][x] = hit ? m : -1; col[y][x] = 1;
      if (!hit) continue;
      V p = add(o, mul(fw, t)), n = normal(p);
      float dif = cl(dot(n, L), 0, 1), sh = 1, ao = 0;
      float q = .04f; for (int i = 0; i < 26 && q < 3; i++) { float g = map(add(p, mul(L, q)), 0, 0); sh = fminf(sh, 9 * g / q); if (sh < .02f) break; q += cl(g, .05f, .3f); }
      for (int i = 1; i <= 4; i++) { float g = i * .09f; ao += (g - map(add(p, mul(n, g)), 0, 1)) / (1 << i); }
      ao = cl(1 - 3.2f * ao, 0, 1);
      float alb[] = {.52f, .85f, 1.0f, .25f, .56f, .74f}, facing = cl(-dot(n, fw), 0, 1);
      float c = alb[m] * (.2f + .16f * n.y + .86f * dif * cl(sh, 0, 1)) * mix(.35f, 1, ao);
      V r = sub(fw, mul(n, 2 * dot(n, fw))); c += .22f * powf(cl(dot(r, L), 0, 1), 18) * cl(sh, 0, 1) * (m != 4);
      if (m == 2) { float ex = p.x - .37f, ey = p.y - .07f; c = .95f; if (fabsf(ex) < .026f * (1 - ey * ey * 90)) c = .02f; if (ex * ex + ey * ey > .0085f) c = .25f; }
      c *= mix(.3f, 1, cl(facing * 3.4f, 0, 1));
      col[y][x] = powf(cl(c, 0, 1), .62f);
    }
  }
}
int main(int c, char **a) {
  setup();
  float yaw = .42f, pit = .06f; /* turned a little towards us */
  fw = nor(v(-sinf(yaw) * cosf(pit), -sinf(pit), -cosf(yaw) * cosf(pit)));
  rt = nor(cross(fw, v(0, 1, 0))); up = cross(rt, fw);
  ro = sub(v(-1.45f, -1.1f, 0), mul(fw, 8));
  pthread_t th[6]; for (int i = 0; i < 6; i++) pthread_create(&th[i], 0, work, 0);
  for (int i = 0; i < 6; i++) pthread_join(th[i], 0);
  FILE *f = fopen(c > 1 ? a[1] : "dragon.pgm", "wb"); if (!f) return 1; fprintf(f, "P5 %d %d 255\n", W, HH);
  for (int y = 0; y < HH; y++) for (int x = 0; x < W; x++) {
    float k = col[y][x];
    /* A pen line wherever one form passes in front of another. */
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= HH) continue; if (dep[Y][X] - dep[y][x] > .13f || dep[y][x] - dep[Y][X] > .13f) k = fminf(k, .04f); }
    fputc((int)(cl(k, 0, 1) * 255), f);
  }
  fclose(f); return 0;
}
