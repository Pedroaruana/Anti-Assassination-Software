/* Renderizador WebGL do Cordon (legado em JS, tipado em renderer.d.ts). Cidade real (OSM) + raycast + simulação. */
import * as CC from '@cordon/engine'
import CITY from '../data/city.json'
import { getSettings } from '../lib/settings'

const G = window
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, hyp = Math.hypot, min = Math.min, max = Math.max
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v }
  var lerp = function (a, b, t) { return a + (b - a) * t }
  var hash1 = function (n) { var s = Math.sin(n * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s) }
  var FH = 3.4
  var RW = CITY ? CITY.R : 400
  var BG = [3, 8, 13]

  /* ================= MUNDO ================= */
  var WORLD = null
  var TAGNAME = { apartments: 'Edifício residencial', residential: 'Edifício residencial', house: 'Casa', detached: 'Casa', commercial: 'Edifício comercial', office: 'Edifício de escritórios', retail: 'Loja', hotel: 'Hotel', parking: 'Edifício-garagem', garage: 'Garagem', hospital: 'Hospital', school: 'Escola', university: 'Universidade', church: 'Igreja', religious: 'Templo', industrial: 'Galpão', warehouse: 'Galpão', civic: 'Edifício público', public: 'Edifício público', service: 'Subestação', roof: 'Cobertura' }
  function pip(x, z, p) { var c = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { if (((p[i][1] > z) !== (p[j][1] > z)) && (x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) c = !c } return c }
  function triangulate(p) {
    var n = p.length, idx = [], out = [], i, k
    for (i = 0; i < n; i++) idx.push(i)
    var guard = 0
    while (idx.length > 3 && guard++ < 4000) {
      var ear = false
      for (i = 0; i < idx.length; i++) {
        var a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]
        var A = p[a], B = p[b], Cc = p[c]
        var cr = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0])
        if (cr <= 1e-7) continue
        var inside = false
        for (k = 0; k < idx.length; k++) {
          var q = idx[k]; if (q === a || q === b || q === c) continue
          var Q = p[q]
          var d1 = (Q[0] - B[0]) * (A[1] - B[1]) - (A[0] - B[0]) * (Q[1] - B[1])
          var d2 = (Q[0] - Cc[0]) * (B[1] - Cc[1]) - (B[0] - Cc[0]) * (Q[1] - Cc[1])
          var d3 = (Q[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (Q[1] - A[1])
          if (d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9) { inside = true; break }
        }
        if (!inside) { out.push(a, b, c); idx.splice(i, 1); ear = true; break }
      }
      if (!ear) break
    }
    if (idx.length >= 3) for (i = 1; i < idx.length - 1; i++) out.push(idx[0], idx[i], idx[i + 1])
    return out
  }
  function build() {
    if (WORLD) return WORLD
    var W = { bl: [], edges: [], roads: [], parks: [], T: CITY.T, route: [], lamps: [], trees: [], cars: [], peds: [], cams: [], R: RW }
    var seedN = 0
    var CWORLD = CC.buildWorld(CITY)
    W.core = CWORLD; W.bl = CWORLD.buildings; W.edges = CWORLD.edges; W.roads = CWORLD.roads
    CITY.parks.forEach(function (r) { var p = []; for (var k = 0; k < r.p.length; k += 2) p.push([r.p[k], r.p[k + 1]]); var a = 0; for (k = 0; k < p.length; k++) { var q = p[(k + 1) % p.length]; a += p[k][0] * q[1] - q[0] * p[k][1] } if (a < 0) p.reverse(); W.parks.push(p) })
    // rota
    var rt = []; CITY.route.forEach(function (q) { var l = rt[rt.length - 1]; if (!l || hyp(l[0] - q[0], l[1] - q[1]) > 1) rt.push(q) })
    W.route = rt
    function pa(poly, s) { var L = 0; for (var k = 1; k < poly.length; k++) { var l = hyp(poly[k][0] - poly[k - 1][0], poly[k][1] - poly[k - 1][1]); if (s <= L + l || k === poly.length - 1) { var u = l ? clamp((s - L) / l, 0, 1) : 0; return [lerp(poly[k - 1][0], poly[k][0], u), lerp(poly[k - 1][1], poly[k][1], u), (poly[k][0] - poly[k - 1][0]) / (l || 1), (poly[k][1] - poly[k - 1][1]) / (l || 1)] } L += l } return [0, 0, 1, 0] }
    W.pathAt = pa
    // postes, arvores, carros, pedestres
    W.roads.forEach(function (r, ri) {
      if (r.cls >= 3 || r.cls === 2) {
        var step = r.cls === 3 ? 32 : 40
        for (var s = 10; s < r.len - 5; s += step) {
          var q = pa(r.p, s)
          ;[1, -1].forEach(function (sg) {
            var off = r.w / 2 + 2.2
            W.lamps.push([q[0] - q[3] * sg * off, q[1] + q[2] * sg * off, sg])
          })
        }
        if (r.cls === 3) for (var s2 = 14; s2 < r.len - 5; s2 += 15) { var q2 = pa(r.p, s2);[1, -1].forEach(function (sg) { var off = r.w / 2 + 4.5; var tx = q2[0] - q2[3] * sg * off, tz = q2[1] + q2[2] * sg * off; if (hyp(tx, tz) < RW - 8) W.trees.push([tx, tz, 6 + hash1(s2 + sg) * 3]) }) }
      }
      if (r.cls >= 2 && r.len > 50) {
        var n = clamp(Math.round(r.len / 38), 1, r.cls === 3 ? 9 : 5)
        for (var c = 0; c < n; c++) W.cars.push({ road: ri, dir: (c % 2) ? 1 : -1, phase: hash1(ri * 7 + c) * r.len, v: (r.cls === 3 ? 9 : 6.5) + hash1(ri + c * 3) * 4, hue: hash1(ri * 3 + c), big: hash1(ri + c * 11) < 0.1, id: W.cars.length, lane: (r.w / 4) })
      }
      if (r.cls === 0 && r.len > 25 && W.peds.length < 90) W.peds.push({ road: ri, dir: hash1(ri) < 0.5 ? 1 : -1, phase: hash1(ri * 5) * r.len, v: 1.1 + hash1(ri * 9) * 0.5, id: W.peds.length })
    })
    W.parks.forEach(function (p, pi) {
      var minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; p.forEach(function (q) { minx = min(minx, q[0]); maxx = max(maxx, q[0]); minz = min(minz, q[1]); maxz = max(maxz, q[1]) })
      for (var t = 0; t < 70; t++) { var x = lerp(minx, maxx, hash1(pi * 91 + t)), z = lerp(minz, maxz, hash1(pi * 57 + t * 1.3)); if (pip(x, z, p) && hyp(x, z) < RW - 6) W.trees.push([x, z, 7 + hash1(t + pi) * 4]) }
    })
    for (var q3 = 0; q3 < 7; q3++) W.peds.push({ road: -1, loiter: true, dir: q3 % 2 ? 1 : -1, phase: q3 * 17, v: 0.5 + hash1(q3) * 0.4, id: W.peds.length, ox: W.T[0] + (q3 - 3) * 1.1, oz: W.T[1] + (q3 % 3) * 1.4 })
    WORLD = W
    return W
  }
  function carPose(W, c, t) {
    var r = W.roads[c.road], L = r.len, s = ((c.phase + t * c.v) % L + L) % L
    if (c.dir < 0) s = L - s
    var q = W.pathAt(r.p, s), ox = -q[3] * c.dir * c.lane, oz = q[2] * c.dir * c.lane
    return { x: q[0] + ox, z: q[1] + oz, hx: q[2] * c.dir, hz: q[3] * c.dir }
  }
  function pedPose(W, p, t) {
    if (p.loiter) { return { x: p.ox + sin(t * p.v + p.phase) * 6, z: p.oz + cos(t * p.v * 0.7 + p.phase) * 3 } }
    var r = W.roads[p.road], L = r.len, s = ((p.phase + t * p.v) % L + L) % L
    if (p.dir < 0) s = L - s
    var q = W.pathAt(r.p, s)
    return { x: q[0], z: q[1] }
  }

  /* ================= GEOMETRIA ================= */
  function Buf() { this.a = []; this.n = 0 }
  Buf.prototype.v = function (x, y, z, nx, ny, nz, u, v, a, b, c, d) { var A = this.a; A.push(x, y, z, nx, ny, nz, u, v, a, b, c, d); this.n++ }
  function staticMeshes(W) {
    var B = new Buf(), F = new Buf(), E = []
    // predios
    W.bl.forEach(function (b) {
      var p = b.poly, perim = 0, k
      for (k = 0; k < p.length; k++) {
        var P1 = p[k], P2 = p[(k + 1) % p.length], dx = P2[0] - P1[0], dz = P2[1] - P1[1], l = hyp(dx, dz)
        if (l < 0.01) continue
        var nx = dz / l, nz = -dx / l
        var at = [b.id, b.seed, 0, b.glass]
        var u0 = perim, u1 = perim + l
        B.v(P1[0], b.y0, P1[1], nx, 0, nz, u0, b.y0, at[0], at[1], at[2], at[3]); B.v(P2[0], b.y0, P2[1], nx, 0, nz, u1, b.y0, at[0], at[1], at[2], at[3]); B.v(P2[0], b.h, P2[1], nx, 0, nz, u1, b.h, at[0], at[1], at[2], at[3])
        B.v(P1[0], b.y0, P1[1], nx, 0, nz, u0, b.y0, at[0], at[1], at[2], at[3]); B.v(P2[0], b.h, P2[1], nx, 0, nz, u1, b.h, at[0], at[1], at[2], at[3]); B.v(P1[0], b.h, P1[1], nx, 0, nz, u0, b.h, at[0], at[1], at[2], at[3])
        perim += l
        E.push(P1[0], b.h, P1[1], P2[0], b.h, P2[1])
        if (b.y0 > 0.5) E.push(P1[0], b.y0, P1[1], P2[0], b.y0, P2[1])
        if (k % 1 === 0) E.push(P1[0], b.y0, P1[1], P1[0], b.h, P1[1])
      }
      var tri = triangulate(p)
      for (k = 0; k < tri.length; k++) { var q = p[tri[k]]; B.v(q[0], b.h, q[1], 0, 1, 0, q[0], q[1], b.id, b.seed, 1, b.glass) }
      // equipamentos no terraço
      if (b.area > 160 && b.h > 8) {
        var nu = b.area > 700 ? 3 : b.area > 300 ? 2 : 1
        for (var e = 0; e < nu; e++) {
          var tx = b.cx + (hash1(b.id * 13 + e) - 0.5) * sqrt(b.area) * 0.5, tz = b.cz + (hash1(b.id * 29 + e) - 0.5) * sqrt(b.area) * 0.5
          if (!pip(tx, tz, p) || !pip(tx + 4, tz + 3, p)) continue
          var uh = 1.8 + hash1(b.id + e * 5) * 2.4
          box(B, tx, b.h, tz, tx + 4, b.h + uh, tz + 3, b.id, b.seed)
        }
        if (b.h > 70) {
          var mx = b.cx, mz = b.cz
          if (pip(mx, mz, p)) { box(B, mx - 0.4, b.h, mz - 0.4, mx + 0.4, b.h + 14, mz + 0.4, b.id, b.seed); W.beacons = W.beacons || []; W.beacons.push([mx, b.h + 14.5, mz, b.id]) }
        }
      }
    })
    // chao
    var G0 = RW + 700
    ;[[-G0, -G0], [G0, -G0], [G0, G0], [-G0, -G0], [G0, G0], [-G0, G0]].forEach(function (q) { F.v(q[0], 0, q[1], 0, 1, 0, q[0], q[1], 0, 0, 0, 0) })
    // lateral da placa
    for (var i = 0; i < 128; i++) {
      var a0 = i / 128 * TAU, a1 = (i + 1) / 128 * TAU
      var X0 = cos(a0) * RW, Z0 = sin(a0) * RW, X1 = cos(a1) * RW, Z1 = sin(a1) * RW
      F.v(X0, 0, Z0, cos(a0), 0, sin(a0), 0, 0, 0, 0, 5, 0); F.v(X1, 0, Z1, cos(a1), 0, sin(a1), 0, 0, 0, 0, 5, 0); F.v(X1, -22, Z1, cos(a1), 0, sin(a1), 0, 0, 0, 0, 5, 0)
      F.v(X0, 0, Z0, cos(a0), 0, sin(a0), 0, 0, 0, 0, 5, 0); F.v(X1, -22, Z1, cos(a1), 0, sin(a1), 0, 0, 0, 0, 5, 0); F.v(X0, -22, Z0, cos(a0), 0, sin(a0), 0, 0, 0, 0, 5, 0)
      E.push(X0, 0.05, Z0, X1, 0.05, Z1)
    }
    // parques
    W.parks.forEach(function (p) { var tri = triangulate(p); tri.forEach(function (k) { F.v(p[k][0], 0.02, p[k][1], 0, 1, 0, p[k][0], p[k][1], 0, 0, 3, 0) }) })
    // ruas
    function ribbon(r, width, y, kind) {
      var p = r.p, n = p.length, left = [], right = []
      for (var k = 0; k < n; k++) {
        var a = p[max(0, k - 1)], b = p[min(n - 1, k + 1)]
        var tx = b[0] - a[0], tz = b[1] - a[1], tl = hyp(tx, tz) || 1; tx /= tl; tz /= tl
        left.push([p[k][0] - tz * width / 2, p[k][1] + tx * width / 2]); right.push([p[k][0] + tz * width / 2, p[k][1] - tx * width / 2])
      }
      for (k = 1; k < n; k++) {
        var s0 = r.L[k - 1], s1 = r.L[k]
        var A = [left[k - 1], right[k - 1], right[k], left[k - 1], right[k], left[k]], U = [[-1, s0], [1, s0], [1, s1], [-1, s0], [1, s1], [-1, s1]]
        for (var q = 0; q < 6; q++) F.v(A[q][0], y, A[q][1], 0, 1, 0, U[q][0], U[q][1], 0, r.w, kind, r.ow || 0)
      }
    }
    W.roads.slice().sort(function (a, b) { return a.cls - b.cls }).forEach(function (r) {
      if (r.cls >= 2) ribbon(r, r.w + 7, 0.03, 2)
    })
    W.roads.slice().sort(function (a, b) { return a.cls - b.cls }).forEach(function (r, i) {
      if (r.cls >= 2) ribbon(r, r.w, 0.05 + r.cls * 0.01, 1)
      else if (r.cls === 1) ribbon(r, r.w, 0.045, 1)
      else ribbon(r, r.w, 0.04, 4)
    })
    return { B: B, F: F, E: new Float32Array(E) }
  }
  function box(B, x0, y0, z0, x1, y1, z1, id, seed) {
    var at = [id, seed, 2, 0]
    function q(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz) {
      var P = [[ax, ay, az], [bx, by, bz], [cx, cy, cz], [ax, ay, az], [cx, cy, cz], [dx, dy, dz]]
      P.forEach(function (p) { B.v(p[0], p[1], p[2], nx, ny, nz, p[0] + p[2], p[1], at[0], at[1], at[2], at[3]) })
    }
    q(x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, 0, 0, -1); q(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1)
    q(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0); q(x1, y0, z0, x1, y0, z1, x1, y1, z1, x1, y1, z0, 1, 0, 0)
    q(x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1, 0, 1, 0)
  }

  /* ================= SHADERS ================= */
  var VS_SCENE = 'attribute vec3 aP;attribute vec3 aN;attribute vec2 aUV;attribute vec4 aA;uniform mat4 uVP;varying vec3 vP;varying vec3 vN;varying vec2 vUV;varying vec4 vA;void main(){vP=aP;vN=aN;vUV=aUV;vA=aA;gl_Position=uVP*vec4(aP,1.0);}'
  var COMMON = 'precision highp float;uniform vec3 uEye;uniform vec3 uT;uniform vec3 uScan;uniform float uLit;uniform float uDay;uniform vec3 uSun;uniform float uHolo;uniform float uTime;uniform float uR;uniform vec3 uFog;uniform float uFogK;uniform vec4 uHot[7];uniform vec3 uHotC[7];uniform float uSel;uniform float uTid;uniform float uRings;float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
  var FS_B = COMMON + 'varying vec3 vP;varying vec3 vN;varying vec2 vUV;varying vec4 vA;void main(){vec3 N=normalize(vN);vec3 V=uEye-vP;float dist=length(V);V/=dist;float seed=vA.y;float kind=vA.z;float gl=vA.w;float pk=floor(seed*5.0);'
    + 'vec3 wallC=pk<1.0?vec3(.075,.12,.17):pk<2.0?vec3(.09,.105,.125):pk<3.0?vec3(.125,.10,.09):pk<4.0?vec3(.07,.115,.13):vec3(.11,.125,.15);'
    + 'vec3 col=wallC;vec3 emis=vec3(0.0);float fr=pow(1.0-max(dot(N,V),0.0),3.0);'
    + 'if(kind<0.5){float cw=2.9+seed*1.7;vec2 c=vec2(vUV.x/cw,vUV.y/3.4);vec2 id=floor(c);vec2 f=fract(c);vec2 lo=mix(vec2(.16,.22),vec2(.03,.05),gl);vec2 hi=mix(vec2(.84,.78),vec2(.97,.95),gl);'
    + 'float win=smoothstep(lo.x,lo.x+.05,f.x)*smoothstep(hi.x,hi.x-.05,f.x)*smoothstep(lo.y,lo.y+.06,f.y)*smoothstep(hi.y,hi.y-.06,f.y);'
    + 'float occ=.25+.75*h21(vec2(vA.x,7.0));float hh=h21(id+seed*37.0+vA.x*1.7);float row=h21(vec2(id.y,vA.x*3.1));float lit=step(1.0-uLit*(0.2+1.1*occ),hh);lit=max(lit,step(1.0-uLit*0.55,row)*step(.35,h21(id+vA.x*5.0)));'
    + 'vec3 warm=mix(vec3(1.0,.70,.40),vec3(.60,.86,1.0),h21(id+.5+seed));float inten=(.55+.5*h21(id+3.3))*(.5+.8*occ);'
    + 'vec3 R=reflect(-V,N);vec3 sky=mix(vec3(.015,.04,.07),vec3(.09,.30,.42),clamp(R.y*1.3+.2,0.0,1.0));vec3 gd=vec3(.012,.032,.05)+sky*(.18+.7*fr)*(.35+.65*gl);'
    + 'col=mix(wallC*(1.0-.4*fr),gd,win);emis=warm*inten*lit*win*(.5+.35*gl);'
    + 'if(vUV.y<5.4&&vA.x>=0.0){float sc=floor(vUV.x/5.5);float sh=h21(vec2(sc,vA.x));float sf=smoothstep(.3,.7,vUV.y)*smoothstep(5.4,4.4,vUV.y);vec3 neon=sh>.8?vec3(.15,.75,1.0):sh>.6?vec3(1.0,.25,.5):vec3(1.0,.78,.48);emis+=neon*sf*step(.3,sh)*(.25+.4*sh)*(.5+uLit*1.2);}'
    + 'col*=mix(.45,1.0,smoothstep(0.0,18.0,vUV.y));float fw=smoothstep(uHolo>.5?240.0:70.0,uHolo>.5?620.0:260.0,dist);col=mix(col,mix(wallC,gd,.55),fw);emis=mix(emis,vec3(1.0,.7,.42)*.16*occ*uLit*(.5+gl),fw);}'
    + 'else if(kind<1.5){col=vec3(.06,.09,.12)+vec3(.015)*h21(floor(vP.xz*.6));col+=vec3(.02,.05,.07)*fr;}else{col=vec3(.09,.115,.14);}'
    + 'float nl=max(dot(N,uSun),0.0);col*=(.55+.7*nl)*(1.0+uDay*3.5);col+=vec3(.015,.06,.09)*fr*uHolo;'
    + 'float dT=length(vP.xz-uT.xz);float wv=exp(-pow((dT-uScan.x)/2.2,2.0))*uScan.z;emis+=vec3(.25,.9,1.0)*wv*1.1;emis+=vec3(.2,.85,1.0)*exp(-pow((vP.y-uScan.y)/.5,2.0))*uHolo*.7*smoothstep(uR,uR-40.0,dT);'
    + 'for(int i=0;i<7;i++){if(abs(vA.x-uHot[i].x)<.5){float s=(float(i)==uSel)?1.0:.3;emis+=uHotC[i]*(.07+.3*s)*(.35+fr*1.4);}}'
    + 'if(abs(vA.x-uTid)<.5)emis+=vec3(.05,.35,.5)*.35*(.4+fr);'
    + 'vec3 o=col+emis;float fg=1.0-exp(-pow(dist*uFogK,2.0));fg=max(fg,.35*(1.0-exp(-max(0.0,25.0-vP.y)*.002*dist)));o=mix(o,uFog,fg);'
    + 'float a=uHolo>.5?smoothstep(uR+6.0,uR-14.0,dT):1.0;gl_FragColor=vec4(o,a);}'
  var FS_F = COMMON + 'varying vec3 vP;varying vec3 vN;varying vec2 vUV;varying vec4 vA;void main(){vec3 V=uEye-vP;float dist=length(V);V/=dist;float kind=vA.z;float dT=length(vP.xz-uT.xz);float dO=length(vP.xz);vec3 col;vec3 emis=vec3(0.0);'
    + 'if(kind>4.5){col=vec3(.012,.03,.045);col+=vec3(.0,.1,.15)*exp(-pow((vP.y+1.0)/1.2,2.0));}'
    + 'else if(kind<0.5){col=vec3(.012,.04,.062);float g1=abs(fract(vP.x/10.0-.5)-.5)*10.0;float g2=abs(fract(vP.z/10.0-.5)-.5)*10.0;float gr=(1.0-smoothstep(0.0,.12,min(g1,g2)))*.05*uHolo;float gx=abs(fract(vP.x/50.0-.5)-.5)*50.0;float gz=abs(fract(vP.z/50.0-.5)-.5)*50.0;gr+=(1.0-smoothstep(0.0,.2,min(gx,gz)))*.07*uHolo;emis+=vec3(.25,.8,1.0)*gr;}'
    + 'else if(kind<1.5){float u=vUV.x;float w=vA.y;col=vec3(.022,.034,.045)+vec3(.012)*h21(floor(vP.xz*2.0));float edge=smoothstep(.9,.94,abs(u))*(1.0-smoothstep(.96,1.0,abs(u)));emis+=vec3(.5,.6,.65)*edge*.35;'
    + 'float dash=step(mod(vUV.y,9.0),4.5);if(w>=11.0){float dbl=smoothstep(.04,.0,abs(abs(u)-.04));emis+=vec3(.9,.7,.25)*dbl*.35;}else emis+=vec3(.7,.8,.85)*smoothstep(.04,.0,abs(u))*dash*.3;'
    + 'float gloss=pow(1.0-abs(V.y),3.0);emis+=vec3(.03,.08,.12)*gloss*(.6+.8*h21(floor(vP.xz*.3)));}'
    + 'else if(kind<2.5){col=vec3(.05,.085,.115)+vec3(.012)*h21(floor(vP.xz*1.4));float tl=abs(fract(vP.x*.7+vP.z*.5)-.5);emis+=vec3(.06,.12,.16)*smoothstep(.02,.0,abs(tl-.5))*.5;}'
    + 'else if(kind<3.5){col=vec3(.012,.085,.07)+vec3(.012,.04,.03)*h21(floor(vP.xz*1.7));}else{col=vec3(.06,.1,.13);}'
    + 'if(uHolo>.5){float ring=0.0;for(int i=1;i<4;i++){float rr=float(i)*100.0;float an=atan(vP.z-uT.z,vP.x-uT.x);ring+=exp(-pow((dT-rr)/.55,2.0))*step(.45,fract(an*rr/9.0))*uRings;}emis+=vec3(.3,.85,1.0)*ring*.7;'
    + 'emis+=vec3(.25,.9,1.0)*exp(-pow((dT-uScan.x)/2.6,2.0))*uScan.z*1.0;emis+=vec3(.0,.05,.08)*step(dT,uScan.x)*uScan.z;'
    + 'emis+=vec3(.2,.8,1.0)*exp(-pow((dO-uR)/1.4,2.0))*.9;}'
    + 'vec3 o=col+emis;float fg=1.0-exp(-pow(dist*uFogK,2.0));o=mix(o,uFog,fg);float a=uHolo>.5?(1.0-smoothstep(uR-.5,uR+1.5,dO)):1.0;if(uHolo>.5&&a<.01&&kind<4.5&&kind>=0.0&&vN.y>.5)discard;gl_FragColor=vec4(o,a);}'
  var VS_S = 'attribute vec3 aP;attribute vec4 aC;uniform mat4 uVP;uniform float uPx;varying vec4 vC;void main(){gl_Position=uVP*vec4(aP,1.0);vC=aC;gl_PointSize=clamp(aC.w*uPx/max(gl_Position.w,.5),1.0,110.0);}'
  var FS_S = 'precision mediump float;varying vec4 vC;uniform float uK;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.0;float a=exp(-r*r*4.0)*(1.0-smoothstep(.85,1.0,r));gl_FragColor=vec4(vC.rgb*a*uK,a);}'
  var VS_Q = 'attribute vec3 aP;attribute vec2 aUV;attribute vec4 aC;uniform mat4 uVP;varying vec2 vUV;varying vec4 vC;varying float vW;void main(){gl_Position=uVP*vec4(aP,1.0);vUV=aUV;vC=aC;vW=gl_Position.w;}'
  var FS_Q = 'precision mediump float;varying vec2 vUV;varying vec4 vC;varying float vW;uniform float uMode;uniform float uK;uniform vec3 uT;uniform float uR;uniform vec3 uScan;void main(){float a;if(uMode<.5){a=exp(-dot(vUV,vUV)*3.0);}else{a=pow(max(1.0-vUV.y,0.0),1.4)*(1.0-vUV.x*vUV.x)*smoothstep(0.0,.06,vUV.y);}'
    + 'if(uMode>1.5){float dd=max(abs(vUV.x),abs(vUV.y));a=smoothstep(1.0,.55,dd)*(.35+.65*smoothstep(.4,.8,dd));}'
    + 'gl_FragColor=vec4(vC.rgb*a*vC.w*uK,1.0);}'
  var VS_H = 'attribute vec3 aP;attribute vec2 aUV;attribute vec4 aC;uniform mat4 uVP;varying vec2 vUV;varying vec4 vC;void main(){gl_Position=uVP*vec4(aP,1.0);vUV=aUV;vC=aC;}'
  var FS_H = 'precision mediump float;varying vec2 vUV;varying vec4 vC;uniform float uScanR;uniform float uK;void main(){float age=uScanR-vC.w;if(age<0.0)discard;float dd=max(abs(vUV.x),abs(vUV.y));float a=smoothstep(1.0,.72,dd);float fresh=1.0+3.0*exp(-age/9.0);gl_FragColor=vec4(vC.rgb*a*fresh*uK,1.0);}'
  var VS_L = 'attribute vec3 aP;uniform mat4 uVP;uniform vec3 uEye;varying float vD;void main(){gl_Position=uVP*vec4(aP,1.0);vD=length(uEye-aP);}'
  var FS_L = 'precision mediump float;varying float vD;uniform vec4 uCol;uniform float uFogK;void main(){float f=exp(-pow(vD*uFogK,2.0));gl_FragColor=vec4(uCol.rgb*uCol.a*f,1.0);}'
  var VS_C = 'attribute vec3 aP;attribute vec3 aN;attribute vec3 aCol;uniform mat4 uVP;varying vec3 vN;varying vec3 vCol;varying vec3 vP;void main(){gl_Position=uVP*vec4(aP,1.0);vN=aN;vCol=aCol;vP=aP;}'
  var FS_C = 'precision mediump float;varying vec3 vN;varying vec3 vCol;varying vec3 vP;uniform vec3 uEye;uniform vec3 uFog;uniform float uFogK;uniform float uDay;void main(){vec3 L=normalize(vec3(-.35,.8,-.45));float nl=max(dot(normalize(vN),L),0.0);vec3 c=vCol*(.4+.8*nl)*(1.0+uDay*2.5);float d=length(uEye-vP);float fg=1.0-exp(-pow(d*uFogK,2.0));gl_FragColor=vec4(mix(c,uFog,fg),1.0);}'
  var VS_P = 'attribute vec2 aP;varying vec2 vUV;void main(){vUV=aP*.5+.5;gl_Position=vec4(aP,0.0,1.0);}'
  var FS_BRIGHT = 'precision mediump float;varying vec2 vUV;uniform sampler2D uTex;void main(){vec4 c=texture2D(uTex,vUV);float l=max(max(c.r,c.g),c.b);float k=smoothstep(.42,1.0,l);gl_FragColor=vec4(c.rgb*k*c.a,1.0);}'
  var FS_BLUR = 'precision mediump float;varying vec2 vUV;uniform sampler2D uTex;uniform vec2 uDir;void main(){vec3 s=texture2D(uTex,vUV).rgb*.227;s+=(texture2D(uTex,vUV+uDir*1.38).rgb+texture2D(uTex,vUV-uDir*1.38).rgb)*.316;s+=(texture2D(uTex,vUV+uDir*3.2).rgb+texture2D(uTex,vUV-uDir*3.2).rgb)*.07;gl_FragColor=vec4(s,1.0);}'
  var FS_COMP = 'precision highp float;varying vec2 vUV;uniform sampler2D uScene;uniform sampler2D uBloom;uniform float uBloomK;uniform float uFeed;uniform float uTime;uniform vec2 uRes;uniform float uHorizon;uniform float uDayK;float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
    + 'void main(){vec2 uv=vUV;vec4 sc=texture2D(uScene,uv);vec3 bg;if(uFeed>.5){float t=clamp((uv.y-uHorizon)/(1.0-uHorizon),0.0,1.0);bg=mix(vec3(.12,.2,.28),vec3(.02,.05,.09),pow(t,.6));}else{float d=length((uv-vec2(.5,.52))*vec2(1.0,.7));bg=mix(vec3(.025,.075,.11),vec3(.008,.018,.03),smoothstep(0.0,.7,d));}'
    + 'if(uFeed<.5)bg=mix(bg,vec3(.20,.34,.48)*(1.0-.5*length(uv-.5)),uDayK*.8);vec3 c=mix(bg,sc.rgb,sc.a);vec3 b=texture2D(uBloom,uv).rgb;c+=b*uBloomK;'
    + 'if(uFeed>.5){float ca=.0016;c.r=mix(bg.r,texture2D(uScene,uv+vec2(ca,0.)).r,sc.a)+b.r*uBloomK;c.b=mix(bg.b,texture2D(uScene,uv-vec2(ca,0.)).b,sc.a)+b.b*uBloomK;c*=vec3(.82,.98,1.05);float sl=.9+.1*sin(uv.y*uRes.y*3.14159);c*=sl;c+=(h21(uv*uRes+uTime)-.5)*.035;c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.25);}'
    + 'float vg=smoothstep(.95,.35,length((uv-.5)*vec2(1.0,.85)));c*=mix(.55,1.0,vg);c=1.0-exp(-c*1.35);c=pow(c,vec3(.95));gl_FragColor=vec4(c,1.0);}'

  /* ================= INSTANCIA ================= */
  function create(canvas, opts) {
    opts = opts || {}
    var ST = getSettings()
    if (ST.quality === 'baixa') { opts.dpr = 1; opts.ss = 1 } else if (ST.quality === 'alta') { opts.dpr = 1.5; opts.ss = 1.4 }
    var W = build()
    var feed = (opts.mode || 'scan') === 'feed'
    var T = { x: W.T[0], z: W.T[1] }
    if (opts.tx != null) { T.x = opts.tx; T.z = opts.tz }
    var cam = { yaw: opts.yaw != null ? opts.yaw : 0.6, pitch: opts.pitch != null ? opts.pitch : 0.62, dist: opts.dist || 900, tx: 0, ty: 20, tz: 0, fov: opts.fov || 34 }
    var camG = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, tx: 0, ty: 15, tz: 0 }
    var cfg = { auto: !!opts.auto, wheel: !!opts.wheel, pick: !!opts.pick, drag: opts.drag !== false, loop: !!opts.loop, labels: opts.labels !== false }
    var layers = { rays: true, heat: ST.heat !== false, route: true, rings: ST.rings !== false, labels: cfg.labels && ST.labels !== false, cams: ST.cams !== false, traffic: ST.traffic !== false, scanplane: true, edges: true }
    var hour = opts.hour != null ? opts.hour : (ST.hour != null ? ST.hour : 21)
    var S = { compare: false, comparePos: 0.5, loading: !feed, error: '', hours: [], ready: false, busy: false, scanning: false, scanR: opts.preScanned ? 9999 : 0, sel: 0, routeOn: false, routeS: 0, routeE: 0, vantages: [], agg: 0, curve: [], peak: { s: 0, e: 0 }, mitig: { screen: false, canopy: false, vehicle: false }, baseAgg: null, stats: { buildings: 0, samples: 0, visible: 0, candidates: 0, boxes: 0, ms: 0 } }
    var time = opts.time || 0
    var pins = [], pinSel = -1, visible = true, destroyed = false, raf = 0, userTouched = -10, dragging = null
    var rays = []
    var fps = 60, fpsAcc = 0, fpsN = 0, lastUpdate = 0, lastT = 0
    var feedCam = null
    var camv = { ex: 0, ey: 0, ez: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, fpx: 800, cx: 0, cy: 0, w: 800, h: 500 }
    var dpr = 1, CW = 800, CH = 500

    /* ----- canvas HUD ----- */
    var hud = opts.hud
    if (!hud) {
      hud = document.createElement('canvas')
      hud.setAttribute('aria-hidden', 'true')
      hud.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block'
      var par = canvas.parentNode
      if (par && !par.style.position) par.style.position = 'relative'
      if (canvas.style.position === 'absolute') { hud.style.left = canvas.style.left || '0'; hud.style.top = canvas.style.top || '0' }
      if (par) par.insertBefore(hud, canvas.nextSibling)
    }
    var hx = hud.getContext('2d')

    /* ----- GL ----- */
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl')
    if (!gl) {
      var msg = function () {
        hud.width = hud.clientWidth || 600; hud.height = hud.clientHeight || 400
        hx.fillStyle = '#03070C'; hx.fillRect(0, 0, hud.width, hud.height)
        hx.fillStyle = '#FFB547'; hx.font = '600 18px ' + '"Martian Mono",monospace'; hx.textAlign = 'center'
        hx.fillText('WEBGL INDISPONÍVEL', hud.width / 2, hud.height / 2 - 10)
        hx.fillStyle = '#9DBBCD'; hx.font = '12px "Martian Mono",monospace'
        hx.fillText('Ative a aceleração gráfica do navegador ou use um navegador atual.', hud.width / 2, hud.height / 2 + 16)
      }
      msg()
      var no = function () {}
      return { destroy: no, version: '0.7.0', snapshot: function () { return { ready: false, loading: false, error: 'webgl', vantages: [], curve: [], hours: [], stats: { buildings: 0, samples: 0, visible: 0, candidates: 0, boxes: 0, ms: 0 }, mitig: {}, T: T, det: { cars: 0, peds: 0 }, sunEl: [], sun: { elevation: 0, azimuth: 0 } } }, setLayer: no, layer: no, select: no, setHour: no, setCompare: no, setComparePos: no, setCam: no, scan: no, route: no, stopRoute: no, setRouteS: no, setTarget: no, setMitig: no, setPins: no, setFeedCam: no, renderStill: no, cams: [], evaluateMitigations: function () { return Promise.resolve({}) } }
    }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { var m = gl.getShaderInfoLog(s); if (G.console) G.console.error('shader', m); throw new Error(m) } return s }
    function prog(vs, fs, attrs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a) }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); p.u = {}; return p }
    function U(p, n) { if (!(n in p.u)) p.u[n] = gl.getUniformLocation(p, n); return p.u[n] }
    var pB = prog(VS_SCENE, FS_B, ['aP', 'aN', 'aUV', 'aA']), pF = prog(VS_SCENE, FS_F, ['aP', 'aN', 'aUV', 'aA'])
    var pS = prog(VS_S, FS_S, ['aP', 'aC']), pQ = prog(VS_Q, FS_Q, ['aP', 'aUV', 'aC']), pH = prog(VS_H, FS_H, ['aP', 'aUV', 'aC'])
    var pL = prog(VS_L, FS_L, ['aP']), pC = prog(VS_C, FS_C, ['aP', 'aN', 'aCol'])
    var pBr = prog(VS_P, FS_BRIGHT, ['aP']), pBl = prog(VS_P, FS_BLUR, ['aP']), pCo = prog(VS_P, FS_COMP, ['aP'])
    function vbo(data, usage) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b }
    var meshes = W._mesh || (W._mesh = staticMeshes(W))
    var vB = vbo(new Float32Array(meshes.B.a)), nB = meshes.B.n
    var vF = vbo(new Float32Array(meshes.F.a)), nF = meshes.F.n
    var vE = vbo(meshes.E), nE = meshes.E.length / 3
    var quad = vbo(new Float32Array([-1, -1, 3, -1, -1, 3]))
    var dyn = gl.createBuffer(), dynH = gl.createBuffer(), dynHB = gl.createBuffer(), dynHA = gl.createBuffer(), mitBuf = gl.createBuffer()
    var heatN = 0
    var fbo = { w: 0, h: 0 }
    function mkTex(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t }
    function mkFbo(w, h, depth) { var t = mkTex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); var rb = null; if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb) } return { f: f, t: t, w: w, h: h } }
    var rtS = null, rtA = null, rtB = null, rtC = null
    function ensureFbo(w0, h0) {
      var ss = feed ? 1 : (opts.ss || 1.4), w = Math.round(w0 * ss), h = Math.round(h0 * ss)
      if (fbo.w === w && fbo.h === h) return
      fbo.w = w; fbo.h = h
      var bw = max(8, w >> 2), bh = max(8, h >> 2)
      rtS = mkFbo(w, h, true); rtA = mkFbo(bw, bh, false); rtB = mkFbo(bw, bh, false)
    }

    /* ----- oclusores e exposição: o cálculo vive em @cordon/engine (TypeScript), no Worker ----- */
    var CWD = W.core
    var mitV = { edges: [], slabs: [] }, grid = null, cands = [], sampleData = new Float32Array(0)
    var ROUTE = null, RP = { pts: [], k: 0 }, RL = [0], RLEN = 1, RB = 0.5, tid = -1
    var riskColor = CC.riskColor
    function rebuildGrid() { grid = new CC.OccluderGrid({ edges: W.edges.concat(mitV.edges), slabs: mitV.slabs }) }
    function los(ax, ay, az, bx, by, bz) { return grid.los(ax, ay, az, bx, by, bz) }
    function setRoute(r) { ROUTE = r; RP = { pts: r.pts, k: r.k }; RL = r.L; RLEN = r.len; RB = r.B }
    function routeAt(s) { return CC.routeAt(ROUTE, s) }
    function exposureAt(px, pz) { return CC.exposureAt(grid, cands, T, px, pz, hour, RW) }
    function findTid() { var bd = 1e9; tid = -1; W.bl.forEach(function (b) { for (var k = 0; k < b.poly.length; k++) { var d = hyp(b.poly[k][0] - T.x, b.poly[k][1] - T.z); if (d < bd) { bd = d; tid = b.id } } }) }
    setRoute(CC.buildRoute(CWD, T, W.route)); rebuildGrid(); findTid()

    var worker = null, reqId = 0, pending = {}, latest = 0, workerMode = 'main'
    function onWorkerMsg(e) {
      var m = e.data
      if (m.type === 'ready') { workerMode = 'worker'; return }
      var cb = pending[m.id]; if (!cb) return
      delete pending[m.id]
      cb(m.type === 'error' ? null : m.res, m.message)
    }
    function startWorker() {
      if (feed || opts.noWorker || !G.Worker) return
      try {
        worker = new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = onWorkerMsg
        worker.onerror = function () { worker = null; workerMode = 'main'; var ids = Object.keys(pending); ids.forEach(function (id) { var m = pending[id]; delete pending[id]; m && m(null, 'worker') }); requestCompute() }
        worker.postMessage({ type: 'init', city: CITY })
      } catch (err) { worker = null }
    }
    function post(msg, cb) {
      var id = ++reqId; msg.id = id; pending[id] = cb
      if (worker) { worker.postMessage(msg); return }
      setTimeout(function () {
        var res = null, em = ''
        try { res = msg.type === 'compute' ? CC.runCompute(CWD, msg.req) : CC.evaluateMitigations(CWD, msg.target, msg.hour, msg.fallbackRoute) } catch (err) { em = String(err) }
        var c = pending[id]; delete pending[id]; c && c(res, em)
      }, 0)
    }
    var mitN = 0, cmpSnap = null
    function upload(buf, data) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW) }
    function buildMitMesh(set) {
      var mm = CC.buildMitigation(CWD, T, ROUTE, set)
      var a = [], c = [0.36, 0.88, 0.64, 0.6]
      var Pq = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
      mm.edges.forEach(function (e) {
        var pts = [[e.x1, e.y0, e.z1], [e.x2, e.y0, e.z2], [e.x2, e.y1, e.z2], [e.x1, e.y0, e.z1], [e.x2, e.y1, e.z2], [e.x1, e.y1, e.z1]]
        pts.forEach(function (p, i) { a.push(p[0], p[1], p[2], Pq[i][0], Pq[i][1], c[0], c[1], c[2], c[3]) })
      })
      mm.slabs.forEach(function (sl) {
        var P = sl.poly, idx = [0, 1, 2, 0, 2, 3]
        idx.forEach(function (k, i) { a.push(P[k][0], sl.y1, P[k][1], Pq[i][0], Pq[i][1], c[0], c[1], c[2], c[3]) })
      })
      mitN = a.length / 9
      upload(mitBuf, new Float32Array(a))
    }
    function applyResult(res) {
      S.vantages = res.vantages; S.agg = res.agg; S.curve = res.curve; S.peak = res.peak; S.hours = res.hours; S.stats = res.stats
      cands = res.cands; sampleData = res.sampleData; setRoute(res.route); findTid()
      mitV = CC.buildMitigation(CWD, T, ROUTE, S.mitig); rebuildGrid(); buildMitMesh(S.compare ? { screen: true, canopy: true, vehicle: true } : S.mitig)
      upload(dynH, res.heat); heatN = res.heat.length / 9
      if (res.cmp) {
        upload(dynHB, res.cmp.before.heat); upload(dynHA, res.cmp.after.heat)
        cmpSnap = { before: { agg: res.cmp.before.agg, vantages: res.cmp.before.vantages, n: res.cmp.before.heat.length / 9 }, after: { agg: res.cmp.after.agg, vantages: res.cmp.after.vantages, n: res.cmp.after.heat.length / 9 } }
      } else cmpSnap = null
    }
    function requestCompute(done) {
      var my = ++latest
      S.busy = true; emit(true)
      post({ type: 'compute', req: { target: { x: T.x, z: T.z }, hour: hour, mit: S.mitig, compare: S.compare, fallbackRoute: W.route } }, function (res, err) {
        if (my !== latest) return
        S.busy = false; S.loading = false
        if (!res) { S.error = err || 'falha no cálculo'; emit(true); return }
        S.error = ''; applyResult(res); S.ready = true; emit(true)
        if (done) done()
      })
    }
    var hourTimer = 0
    function sunInfo() { var o = [], i; for (i = 0; i < 24; i++) o.push(CC.sunPosition(i).elevation); return o }
    var SUNEL = sunInfo()

    /* ----- camera ----- */
    function setupCam() {
      var w = CW, h = CH, ex, ey, ez, lx, ly, lz
      if (feed) { ex = feedCam.x; ey = feedCam.y; ez = feedCam.z; lx = feedCam.lx + sin(time * 0.3) * 0.6; ly = feedCam.ly; lz = feedCam.lz }
      else { var cp = cos(cam.pitch); lx = cam.tx; ly = cam.ty; lz = cam.tz; ex = lx + cam.dist * cp * sin(cam.yaw); ey = ly + cam.dist * sin(cam.pitch); ez = lz + cam.dist * cp * cos(cam.yaw) }
      var fx = lx - ex, fy = ly - ey, fz = lz - ez, fl = sqrt(fx * fx + fy * fy + fz * fz); fx /= fl; fy /= fl; fz /= fl
      var rx = -fz, rz = fx, rl = hyp(rx, rz) || 1; rx /= rl; rz /= rl
      var ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy
      camv.ex = ex; camv.ey = ey; camv.ez = ez; camv.rx = rx; camv.ry = 0; camv.rz = rz; camv.ux = ux; camv.uy = uy; camv.uz = uz; camv.fx = fx; camv.fy = fy; camv.fz = fz
      camv.w = w; camv.h = h
      var sx = opts.shiftX || 0, sy = opts.shiftY || 0
      camv.cx = w * (0.5 + sx); camv.cy = h * (0.5 + sy)
      camv.fpx = (h / 2) / Math.tan((feed ? (opts.fov || 62) : cam.fov) * PI / 360)
      var n = 1.0, f = 4200, a = 2 * camv.fpx / w, b = 2 * camv.fpx / h
      var V = [rx, ux, -fx, 0, 0, uy, -fy, 0, rz, uz, -fz, 0, 0, 0, 0, 1]
      V[12] = -(rx * ex + 0 * ey + rz * ez); V[13] = -(ux * ex + uy * ey + uz * ez); V[14] = (fx * ex + fy * ey + fz * ez)
      var Pm = [a, 0, 0, 0, 0, b, 0, 0, -2 * sx, 2 * sy, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]
      var M = new Float32Array(16)
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += Pm[k * 4 + r] * V[c * 4 + k]; M[c * 4 + r] = s }
      camv.M = M
    }
    function P2(x, y, z) {
      var dx = x - camv.ex, dy = y - camv.ey, dz = z - camv.ez
      var cz = dx * camv.fx + dy * camv.fy + dz * camv.fz
      if (cz < 0.5) return null
      var cx = dx * camv.rx + dz * camv.rz, cy = dx * camv.ux + dy * camv.uy + dz * camv.uz
      return [camv.cx + cx / cz * camv.fpx, camv.cy - cy / cz * camv.fpx, cz]
    }

    /* ----- desenho GL ----- */
    function setSceneUniforms(p) {
      gl.uniformMatrix4fv(U(p, 'uVP'), false, camv.M)
      var u = function (n, a, b, c, d) { var l = U(p, n); if (l == null) return; if (d !== undefined) gl.uniform4f(l, a, b, c, d); else if (c !== undefined) gl.uniform3f(l, a, b, c); else gl.uniform1f(l, a) }
      u('uEye', camv.ex, camv.ey, camv.ez); u('uT', T.x, 1.7, T.z)
      u('uScan', S.scanning ? S.scanR : 99999, ((time * 22) % 140) , S.scanning ? 1 : 0)
      var sd = sunDir(); u('uSun', sd[0], sd[1], sd[2]); u('uLit', nightLit()); u('uDay', dayF()); u('uHolo', feed ? 0 : 1); u('uTime', time); u('uR', RW); u('uRings', layers.rings ? 1 : 0)
      var dayFog = dayF()
      u('uFog', lerp(0.012, 0.35, dayFog), lerp(0.04, 0.5, dayFog), lerp(0.065, 0.62, dayFog)); u('uFogK', feed ? 0.0016 : 0.00042 + (1 - dayFog) * 0.0)
      u('uSel', S.sel); u('uTid', tid)
      var hot = new Float32Array(28), hc = new Float32Array(21)
      for (var i = 0; i < 7; i++) { var v = S.vantages[i]; hot[i * 4] = v ? v.b : -9; if (v && layers.rays) { hc[i * 3] = v.color[0] / 255; hc[i * 3 + 1] = v.color[1] / 255; hc[i * 3 + 2] = v.color[2] / 255 } }
      var lh = U(p, 'uHot[0]'); if (lh != null) gl.uniform4fv(lh, hot)
      var lc = U(p, 'uHotC[0]'); if (lc != null) gl.uniform3fv(lc, hc)
    }
    function nightLit() { return lerp(0.5, 0.08, CC.daylight(hour)) }
    function dayF() { return CC.daylight(hour) * 0.55 }
    function sunDir() { var sp = CC.sunPosition(hour); if (sp.elevation < 3) return [-0.35, 0.8, -0.45]; var el = sp.elevation * Math.PI / 180, az = sp.azimuth * Math.PI / 180; return [sin(az) * cos(el), sin(el), -cos(az) * cos(el)] }
    function bindSceneAttribs(buf) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (var i = 0; i < 4; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 48, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 48, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 48, 24); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 48, 32) }
    function offAttribs(n) { for (var i = 0; i < n; i++) gl.disableVertexAttribArray(i) }
    function pushBox(a, cx, cz, hx, hz, w, l, y0, y1, col) {
      // caixa orientada: eixo (hx,hz) = frente
      var fx = hx, fz = hz, rx = -hz, rz = hx
      var pts = []
      var c = [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]].map(function (q) { return [cx + fx * q[0] + rx * q[1], cz + fz * q[0] + rz * q[1]] })
      function face(i, j, nx, nz) { var A = c[i], B = c[j]; var P = [[A, y0], [B, y0], [B, y1], [A, y0], [B, y1], [A, y1]]; P.forEach(function (p) { a.push(p[0][0], p[1], p[0][1], nx, 0, nz, col[0], col[1], col[2]) }) }
      face(0, 1, -rx, -rz); face(1, 2, fx, fz); face(2, 3, rx, rz); face(3, 0, -fx, -fz)
      ;[c[0], c[1], c[2], c[0], c[2], c[3]].forEach(function (p) { a.push(p[0], y1, p[1], 0, 1, 0, col[0] * 1.15, col[1] * 1.15, col[2] * 1.15) })
    }
    var lampSpr = null, lampPool = null
    function drawFrame() {
      var w = canvas.width, h = canvas.height
      ensureFbo(w, h)
      setupCam()
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtS.f); gl.viewport(0, 0, rtS.w, rtS.h)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND)
      // chao + ruas
      gl.useProgram(pF); setSceneUniforms(pF); bindSceneAttribs(vF); gl.drawArrays(gl.TRIANGLES, 0, nF)
      // predios
      gl.useProgram(pB); setSceneUniforms(pB); bindSceneAttribs(vB); gl.drawArrays(gl.TRIANGLES, 0, nB)
      offAttribs(4)
      // arestas
      if (!feed && layers.edges) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false)
        gl.useProgram(pL); gl.uniformMatrix4fv(U(pL, 'uVP'), false, camv.M); gl.uniform3f(U(pL, 'uEye'), camv.ex, camv.ey, camv.ez); gl.uniform4f(U(pL, 'uCol'), 0.25, 0.85, 1.0, 0.26); gl.uniform1f(U(pL, 'uFogK'), 0.0006)
        gl.bindBuffer(gl.ARRAY_BUFFER, vE); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.drawArrays(gl.LINES, 0, nE)
        gl.depthMask(true)
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false)
      // calor nas fachadas (com o controle antes e depois, metade da cena usa cada resultado)
      if (!feed && layers.heat && S.ready) {
        gl.useProgram(pH); gl.uniformMatrix4fv(U(pH, 'uVP'), false, camv.M); gl.uniform1f(U(pH, 'uScanR'), S.scanR >= 9000 ? 99999 : S.scanning ? S.scanR : 0); gl.uniform1f(U(pH, 'uK'), 0.55)
        var heatPass = function (buf, n) {
          if (!n) return
          gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2)
          gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20)
          gl.drawArrays(gl.TRIANGLES, 0, n)
        }
        if (S.compare && cmpSnap) {
          var cx = Math.round(rtS.w * S.comparePos)
          gl.enable(gl.SCISSOR_TEST)
          gl.scissor(0, 0, cx, rtS.h); heatPass(dynHB, cmpSnap.before.n)
          gl.scissor(cx, 0, rtS.w - cx, rtS.h); heatPass(dynHA, cmpSnap.after.n)
          gl.disable(gl.SCISSOR_TEST)
        } else heatPass(dynH, heatN)
      }
      // volumes das contramedidas (no modo antes e depois só aparecem do lado direito)
      if (!feed && mitN && (S.compare ? !!cmpSnap : true)) {
        gl.useProgram(pQ); gl.uniformMatrix4fv(U(pQ, 'uVP'), false, camv.M); gl.uniform1f(U(pQ, 'uMode'), 2); gl.uniform1f(U(pQ, 'uK'), 1.0)
        var cm = S.compare && cmpSnap
        gl.bindBuffer(gl.ARRAY_BUFFER, mitBuf); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2)
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20)
        if (cm) { var cx2 = Math.round(rtS.w * S.comparePos); gl.enable(gl.SCISSOR_TEST); gl.scissor(cx2, 0, rtS.w - cx2, rtS.h) }
        gl.drawArrays(gl.TRIANGLES, 0, mitN)
        if (cm) gl.disable(gl.SCISSOR_TEST)
      }
      // luzes dinamicas
      drawLights()
      gl.depthMask(true); gl.disable(gl.BLEND)
      // post
      gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.f); gl.viewport(0, 0, rtA.w, rtA.h); gl.useProgram(pBr); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtS.t); gl.uniform1i(U(pBr, 'uTex'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtB.f); gl.useProgram(pBl); gl.bindTexture(gl.TEXTURE_2D, rtA.t); gl.uniform1i(U(pBl, 'uTex'), 0); gl.uniform2f(U(pBl, 'uDir'), 1 / rtA.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.f); gl.bindTexture(gl.TEXTURE_2D, rtB.t); gl.uniform2f(U(pBl, 'uDir'), 0, 1 / rtA.h); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtB.f); gl.bindTexture(gl.TEXTURE_2D, rtA.t); gl.uniform2f(U(pBl, 'uDir'), 2 / rtA.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.f); gl.bindTexture(gl.TEXTURE_2D, rtB.t); gl.uniform2f(U(pBl, 'uDir'), 0, 2 / rtA.h); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(pCo)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtS.t); gl.uniform1i(U(pCo, 'uScene'), 0)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtA.t); gl.uniform1i(U(pCo, 'uBloom'), 1)
      gl.uniform1f(U(pCo, 'uBloomK'), feed ? 0.7 : 0.8); gl.uniform1f(U(pCo, 'uFeed'), feed ? 1 : 0); gl.uniform1f(U(pCo, 'uTime'), time % 10); gl.uniform2f(U(pCo, 'uRes'), w, h)
      var hz = 0.5; if (feed) { var q = P2(feedCam.lx + (feedCam.lx - feedCam.x) * 30, 2, feedCam.lz + (feedCam.lz - feedCam.z) * 30); hz = q ? 1 - q[1] / CH : 0.5 }
      gl.uniform1f(U(pCo, 'uDayK'), CC.daylight(hour)); gl.uniform1f(U(pCo, 'uHorizon'), clamp(hz, 0.05, 0.95))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.activeTexture(gl.TEXTURE0)
      gl.disableVertexAttribArray(0)
    }
    var sprBuf = gl.createBuffer(), qBuf = gl.createBuffer(), cBuf = gl.createBuffer(), bBuf = gl.createBuffer()
    function drawLights() {
      var spr = [], qd = [], bm = []
      var night = 1 - dayF() * 1.4
      // postes
      W.lamps.forEach(function (l) {
        var dd = hyp(l[0] - camv.ex, l[1] - camv.ez); if (dd > 1100) return
        if (hyp(l[0], l[1]) > RW) return
        spr.push(l[0], 8.2, l[1], 0.75, 0.55, 0.32, 3.2)
        qd.push([l[0], l[1], 1.0, 0.72, 0.4, 0.2 * night, 13])
      })
      // faróis de baliza em torres altas
      var blink = (Math.floor(time * 1.1) % 2) ? 1 : 0.15
      ;(W.beacons || []).forEach(function (b) { spr.push(b[0], b[1], b[2], 1.0, 0.1, 0.15, 3.4 * blink + 1.2) })
      // carros
      var cars = []
      if (layers.traffic) W.cars.forEach(function (c) {
        var q = carPose(W, c, time)
        if (hyp(q.x, q.z) > RW - 5) return
        var dep = (q.x - camv.ex) * camv.fx + (0 - camv.ey) * camv.fy + (q.z - camv.ez) * camv.fz
        if (dep < 1 || dep > 1100) return
        var len = c.big ? 9 : 4.4, hh = c.big ? 3 : 1.35
        var col = c.big ? [0.1, 0.35, 0.4] : [0.12 + c.hue * 0.45, 0.14 + (1 - c.hue) * 0.2, 0.2 + c.hue * 0.3]
        cars.push({ q: q, len: len, hh: hh, col: col, big: c.big, id: c.id })
        var fx = q.x + q.hx * len * 0.5, fz = q.z + q.hz * len * 0.5, bx = q.x - q.hx * len * 0.5, bz = q.z - q.hz * len * 0.5, sx = -q.hz * 0.7, sz = q.hx * 0.7
        spr.push(fx + sx, 0.65, fz + sz, 1, 0.95, 0.8, 1.6); spr.push(fx - sx, 0.65, fz - sz, 1, 0.95, 0.8, 1.6)
        spr.push(bx + sx, 0.7, bz + sz, 1, 0.1, 0.15, 1.1); spr.push(bx - sx, 0.7, bz - sz, 1, 0.1, 0.15, 1.1)
        bm.push([fx, fz, q.hx, q.hz, 1, 0.92, 0.75, 0.42 * night, 15, 3.4])
        bm.push([bx, bz, -q.hx, -q.hz, 1, 0.1, 0.12, 0.22, 4, 1.8])
      })
      // pedestres
      if (layers.traffic) W.peds.forEach(function (p) { var q = pedPose(W, p, time); if (hyp(q.x, q.z) > RW) return; spr.push(q.x, 1.1, q.z, 0.75, 0.95, 1.0, 1.4) })
      // arvores (vegetacao)
      W.trees.forEach(function (t) { if (hyp(t[0], t[1]) > RW - 4) return; spr.push(t[0], t[2] * 0.7, t[1], 0.02, 0.17, 0.13, t[2] * 0.95) })
      // cameras
      if (!feed && layers.cams && S.camsVisible !== false) W.cams.forEach(function (c) { spr.push(c.x, c.y, c.z, 1, 0.7, 0.2, 4) })
      // alvo / rota
      if (!feed) { spr.push(T.x, 0.6, T.z, 0.5, 0.95, 1, 7) }
      // sprites
      gl.useProgram(pS); gl.uniformMatrix4fv(U(pS, 'uVP'), false, camv.M); gl.uniform1f(U(pS, 'uPx'), camv.fpx * (rtS.w / CW)); gl.uniform1f(U(pS, 'uK'), 1.0)
      var sd = new Float32Array(spr.length / 7 * 7)
      var sa = []; for (var i = 0; i < spr.length; i += 7) { sa.push(spr[i], spr[i + 1], spr[i + 2], spr[i + 3], spr[i + 4], spr[i + 5], spr[i + 6]) }
      gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sa), gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12)
      gl.drawArrays(gl.POINTS, 0, sa.length / 7)
      // quads: pocas de luz
      var qa = []
      qd.forEach(function (q) { var r = q[6], x = q[0], z = q[1]; var P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; P.forEach(function (c) { qa.push(x + c[0] * r, 0.12, z + c[1] * r, c[0], c[1], q[2], q[3], q[4], q[5]) }) })
      gl.useProgram(pQ); gl.uniformMatrix4fv(U(pQ, 'uVP'), false, camv.M); gl.uniform1f(U(pQ, 'uMode'), 0); gl.uniform1f(U(pQ, 'uK'), 1.0)
      function drawQ(arr, mode) {
        gl.uniform1f(U(pQ, 'uMode'), mode)
        gl.bindBuffer(gl.ARRAY_BUFFER, qBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2)
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20)
        gl.drawArrays(gl.TRIANGLES, 0, arr.length / 9)
      }
      if (qa.length) drawQ(qa, 0)
      // feixes dos farois e cones das cameras
      var ba = []
      bm.forEach(function (b) { var x = b[0], z = b[1], dx = b[2], dz = b[3], L = b[8], Wd = b[9], rx = -dz, rz = dx; var A = [[x - rx * 0.3, z - rz * 0.3, -1, 0], [x + rx * 0.3, z + rz * 0.3, 1, 0], [x + dx * L + rx * Wd, z + dz * L + rz * Wd, 1, 1], [x - rx * 0.3, z - rz * 0.3, -1, 0], [x + dx * L + rx * Wd, z + dz * L + rz * Wd, 1, 1], [x + dx * L - rx * Wd, z + dz * L - rz * Wd, -1, 1]]; A.forEach(function (p) { ba.push(p[0], 0.13, p[1], p[2], p[3], b[4], b[5], b[6], b[7]) }) })
      if (!feed && layers.cams) W.cams.forEach(function (c) { var dx = c.lx - c.x, dz = c.lz - c.z, l = hyp(dx, dz); dx /= l; dz /= l; var rx = -dz, rz = dx, L = 120, Wd = 52; var A = [[c.x, c.z, 0, 0], [c.x, c.z, 0, 0], [c.x + dx * L + rx * Wd, c.z + dz * L + rz * Wd, 1, 1], [c.x, c.z, 0, 0], [c.x + dx * L + rx * Wd, c.z + dz * L + rz * Wd, 1, 1], [c.x + dx * L - rx * Wd, c.z + dz * L - rz * Wd, -1, 1]]; A.forEach(function (p) { ba.push(p[0], 0.14, p[1], p[2], p[3], 1, 0.7, 0.2, 0.22) }) })
      if (ba.length) drawQ(ba, 1)
      // carros (solidos)
      gl.disable(gl.BLEND); gl.depthMask(true)
      if (cars.length) {
        var ca = []
        cars.forEach(function (c) { pushBox(ca, c.q.x, c.q.z, c.q.hx, c.q.hz, c.big ? 2.5 : 1.8, c.len, 0.25, c.hh, c.col); if (!c.big) pushBox(ca, c.q.x - c.q.hx * 0.3, c.q.z - c.q.hz * 0.3, c.q.hx, c.q.hz, 1.55, c.len * 0.5, c.hh, c.hh + 0.55, [0.02, 0.05, 0.07]) })
        gl.useProgram(pC); gl.uniformMatrix4fv(U(pC, 'uVP'), false, camv.M); gl.uniform3f(U(pC, 'uEye'), camv.ex, camv.ey, camv.ez); gl.uniform3f(U(pC, 'uFog'), lerp(0.012, 0.35, dayF()), lerp(0.04, 0.5, dayF()), lerp(0.065, 0.62, dayF())); gl.uniform1f(U(pC, 'uFogK'), feed ? 0.0016 : 0.00042); gl.uniform1f(U(pC, 'uDay'), dayF())
        gl.bindBuffer(gl.ARRAY_BUFFER, cBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ca), gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2)
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24)
        gl.drawArrays(gl.TRIANGLES, 0, ca.length / 9)
      }
      gl.enable(gl.BLEND); gl.depthMask(false)
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2)
      W._cars = cars
    }

    /* ----- HUD 2D ----- */
    function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')' }
    var FONT = '"Martian Mono",monospace'
    function chip(c, x, y, t1, t2, col) {
      c.font = '500 10.5px ' + FONT
      var w1 = c.measureText(t1).width, w2 = c.measureText(t2).width, w = w1 + w2 + 14
      x = clamp(x, 6, CW - w - 6); y = clamp(y, 6, CH - 26)
      c.fillStyle = 'rgba(4,10,16,.9)'; c.fillRect(x, y, w, 19)
      c.strokeStyle = rgba(col, 0.9); c.lineWidth = 1
      c.beginPath(); c.moveTo(x, y + 5); c.lineTo(x + 5, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 19); c.lineTo(x, y + 19); c.closePath(); c.stroke()
      c.textAlign = 'left'; c.fillStyle = '#D8EEF9'; c.fillText(t1, x + 7, y + 13); c.fillStyle = rgba(col, 1); c.fillText(t2, x + 7 + w1, y + 13)
    }
    function seg(c, a, b) { var p = P2(a[0], a[1], a[2]), q = P2(b[0], b[1], b[2]); if (!p || !q) return; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke() }
    function eachSide(c, fn) {
      if (S.compare && cmpSnap) {
        var x = CW * S.comparePos, keep = S.vantages
        ;[['before', 0, x], ['after', x, CW]].forEach(function (sd) {
          c.save(); c.beginPath(); c.rect(sd[1], 0, sd[2] - sd[1], CH); c.clip()
          S.vantages = cmpSnap[sd[0]].vantages; fn(); c.restore()
        })
        S.vantages = keep
      } else fn()
    }
    function drawSunAndDivider(c) {
      var sp = CC.sunPosition(hour)
      if (sp.elevation > -4) {
        var el = sp.elevation * Math.PI / 180, az = sp.azimuth * Math.PI / 180
        var q = P2(camv.ex + sin(az) * cos(el) * 3000, camv.ey + sin(el) * 3000, camv.ez - cos(az) * cos(el) * 3000)
        if (q && q[0] > 20 && q[0] < CW - 20 && q[1] > 20 && q[1] < CH - 20) {
          var g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], 26); g.addColorStop(0, 'rgba(255,236,190,.95)'); g.addColorStop(0.3, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,200,120,0)')
          c.fillStyle = g; c.beginPath(); c.arc(q[0], q[1], 26, 0, TAU); c.fill()
          c.font = '500 10px ' + FONT; c.fillStyle = 'rgba(255,225,170,.95)'; c.textAlign = 'center'; c.fillText('SOL ' + Math.round(sp.elevation) + '°', q[0], q[1] + 40); c.textAlign = 'left'
        }
      }
      if (S.compare && cmpSnap) {
        var x = CW * S.comparePos
        c.strokeStyle = 'rgba(207,247,255,.95)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, CH); c.stroke()
        c.fillStyle = '#050E17'; c.strokeStyle = '#CFF7FF'; c.beginPath(); c.arc(x, CH / 2, 13, 0, TAU); c.fill(); c.stroke()
        c.fillStyle = '#CFF7FF'; c.beginPath(); c.moveTo(x - 5, CH / 2); c.lineTo(x - 1, CH / 2 - 4); c.lineTo(x - 1, CH / 2 + 4); c.closePath(); c.fill()
        c.beginPath(); c.moveTo(x + 5, CH / 2); c.lineTo(x + 1, CH / 2 - 4); c.lineTo(x + 1, CH / 2 + 4); c.closePath(); c.fill()
        c.font = '600 11px ' + FONT
        var ly = CH / 2 - 26, lb = 'SEM CONTRAMEDIDAS ' + cmpSnap.before.agg.toFixed(2), la = 'COM AS TRÊS ' + cmpSnap.after.agg.toFixed(2)
        c.fillStyle = 'rgba(3,7,12,.82)'
        c.fillRect(x - 22 - c.measureText(lb).width, ly - 14, c.measureText(lb).width + 12, 20)
        c.fillRect(x + 10, ly - 14, c.measureText(la).width + 12, 20)
        c.textAlign = 'right'; c.fillStyle = '#FFB547'; c.fillText(lb, x - 16, ly)
        c.textAlign = 'left'; c.fillStyle = '#5CE0A4'; c.fillText(la, x + 16, ly)
      }
    }
    function drawHud() {
      var c = hx
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, CW, CH)
      if (feed) { drawFeedHud(c); return }
      var Tp = [T.x, 1.7, T.z]
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'
      eachSide(c, function () { if (S.ready && layers.rays) S.vantages.forEach(function (v) {
        var s = v.s, on = v.i === S.sel
        if (s.d > S.scanR) return
        var reveal = clamp((S.scanR - s.d) / 30, 0, 1)
        c.strokeStyle = rgba(v.color, (on ? 0.2 : 0.09) * reveal); c.lineWidth = on ? 10 : 5; seg(c, Tp, [s.x, s.y, s.z])
        c.strokeStyle = rgba(v.color, (on ? 1 : 0.6) * reveal); c.lineWidth = on ? 2 : 1.1; seg(c, Tp, [s.x, s.y, s.z])
        for (var q = 0; q < (on ? 3 : 1); q++) {
          var u = ((time * (0.45 + v.i * 0.03) + q / 3 + v.i * 0.17) % 1)
          var pp = P2(lerp(Tp[0], s.x, u), lerp(Tp[1], s.y, u), lerp(Tp[2], s.z, u))
          if (pp) { var g = c.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], 9); g.addColorStop(0, rgba([255, 255, 255], 0.95 * reveal)); g.addColorStop(0.35, rgba(v.color, 0.7 * reveal)); g.addColorStop(1, rgba(v.color, 0)); c.fillStyle = g; c.beginPath(); c.arc(pp[0], pp[1], 9, 0, TAU); c.fill() }
        }
      }) })
      for (var i = rays.length - 1; i >= 0; i--) {
        var r = rays[i], age = time - r.t0
        if (age > r.life) { rays.splice(i, 1); continue }
        var a = 1 - age / r.life, u2 = min(1, age / 0.18)
        c.strokeStyle = rgba(r.c, 0.5 * a); c.lineWidth = 0.9
        seg(c, Tp, [lerp(Tp[0], r.x, u2), lerp(Tp[1], r.y, u2), lerp(Tp[2], r.z, u2)])
        if (!r.vis && u2 >= 1) { var xp = P2(r.x, r.y, r.z); if (xp) { c.strokeStyle = rgba([255, 80, 100], 0.9 * a); c.lineWidth = 1.2; c.beginPath(); c.moveTo(xp[0] - 3, xp[1] - 3); c.lineTo(xp[0] + 3, xp[1] + 3); c.moveTo(xp[0] + 3, xp[1] - 3); c.lineTo(xp[0] - 3, xp[1] + 3); c.stroke() } }
      }
      c.globalCompositeOperation = 'source-over'
      // rota
      if (layers.route && S.ready) {
        c.setLineDash([9, 6]); c.lineDashOffset = -time * 22; c.lineWidth = 2; c.strokeStyle = 'rgba(255,100,140,.95)'
        c.beginPath(); var first = true
        RP.pts.forEach(function (q) { var p = P2(q[0], 0.4, q[1]); if (!p) return; if (first) { c.moveTo(p[0], p[1]); first = false } else c.lineTo(p[0], p[1]) }); c.stroke(); c.setLineDash([])
        if (layers.labels) {
          var A = P2(RP.pts[0][0], 0.4, RP.pts[0][1]), Cc = P2(RP.pts[RP.pts.length - 1][0], 0.4, RP.pts[RP.pts.length - 1][1])
          if (A) chip(c, A[0] + 8, A[1] - 8, 'A ', 'EMBARQUE', [255, 77, 122])
          if (Cc) chip(c, Cc[0] + 8, Cc[1] - 8, 'C ', 'SAÍDA', [79, 216, 255])
        }
      }
      // marcadores
      eachSide(c, function () { if (S.ready && layers.rays) S.vantages.forEach(function (v) {
        var s = v.s; if (s.d > S.scanR) return
        var pp = P2(s.x, s.y, s.z); if (!pp) return
        var on = v.i === S.sel
        c.strokeStyle = rgba(v.color, 1); c.fillStyle = '#050E17'; c.lineWidth = 2; c.beginPath(); c.arc(pp[0], pp[1], on ? 6 : 4, 0, TAU); c.fill(); c.stroke()
        if (on) { c.lineWidth = 1; c.strokeStyle = rgba(v.color, 0.6); c.beginPath(); c.arc(pp[0], pp[1], 12 + sin(time * 4) * 2, 0, TAU); c.stroke() }
        if (layers.labels) chip(c, pp[0] + 10, pp[1] - 26, v.id + ' ', Math.round(v.p * 100) + '%', v.color)
      }) })
      // alvo
      var g = P2(T.x, 0.3, T.z)
      if (g) {
        var rr = clamp(40 / g[2] * camv.fpx / 60, 6, 34)
        c.strokeStyle = '#CFF7FF'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(g[0], g[1], rr, rr * 0.5, 0, 0, TAU); c.stroke()
        c.beginPath(); c.moveTo(g[0] - rr * 1.5, g[1]); c.lineTo(g[0] - rr * 0.7, g[1]); c.moveTo(g[0] + rr * 0.7, g[1]); c.lineTo(g[0] + rr * 1.5, g[1]); c.stroke()
        if (layers.labels) chip(c, g[0] + 16, g[1] + 6, 'B ', 'ENTRADA', [207, 247, 255])
      }
      // caminhante
      if (S.routeOn || S.routeS > 0) {
        var pos = routeAt(S.routeS), pg = P2(pos[0], 0, pos[1]), ph = P2(pos[0], 1.9, pos[1])
        if (pg && ph) {
          var r = exposureAt(pos[0], pos[1]); S.routeE = r.e
          c.globalCompositeOperation = 'lighter'
          r.vis.forEach(function (e) { var cc = riskColor(e[1]); c.strokeStyle = rgba(cc, 0.1 + 0.55 * e[1]); c.lineWidth = 0.9 + 1.6 * e[1]; seg(c, [pos[0], 1.7, pos[1]], [e[0].x, e[0].y, e[0].z]) })
          c.globalCompositeOperation = 'source-over'
          c.strokeStyle = '#7FF0FF'; c.lineWidth = 2; c.beginPath(); c.moveTo(pg[0], pg[1]); c.lineTo(ph[0], ph[1]); c.stroke()
          c.fillStyle = '#7FF0FF'; c.beginPath(); c.arc(ph[0], ph[1], 3, 0, TAU); c.fill()
          var rc = riskColor(r.e * 1.3); c.strokeStyle = rgba(rc, 0.9); c.lineWidth = 1.4; c.beginPath(); c.ellipse(pg[0], pg[1], 11, 6, 0, 0, TAU); c.stroke()
          if (layers.labels) chip(c, pg[0] + 14, pg[1] - 34, 'EXP ', r.e.toFixed(2), rc)
        }
      }
      // pins
      pins.forEach(function (p, i) {
        var q = P2(p.x, 0.5, p.z), top = P2(p.x, i === pinSel ? 70 : 42, p.z); if (!q || !top) return
        var on = i === pinSel, col = p.color || [79, 216, 255]
        c.strokeStyle = rgba(col, on ? 1 : 0.8); c.lineWidth = on ? 1.6 : 1; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(top[0], top[1]); c.stroke()
        c.fillStyle = '#050E17'; c.beginPath(); c.arc(top[0], top[1], on ? 6 : 4, 0, TAU); c.fill(); c.stroke()
        c.beginPath(); c.ellipse(q[0], q[1], on ? 18 + sin(time * 3) * 2 : 10, on ? 9 : 5, 0, 0, TAU); c.stroke()
        chip(c, top[0] + 10, top[1] - 10, p.id + ' ', p.tag || '', col)
      })
      // câmeras: rotulos
      if (layers.cams && layers.labels) { c.font = '9.5px ' + FONT; c.textAlign = 'left'; c.fillStyle = 'rgba(255,200,120,.95)'; W.cams.forEach(function (cm) { var q = P2(cm.x, cm.y, cm.z); if (q) c.fillText(cm.id, q[0] + 6, q[1] - 4) }) }
      // aneis
      if (layers.rings) { c.font = '10px ' + FONT; c.fillStyle = 'rgba(127,207,234,.9)'; c.textAlign = 'left';[100, 200, 300].forEach(function (r) { var q = P2(T.x + r * 0.7071, 0.1, T.z + r * 0.7071); if (q) c.fillText(r + ' m', q[0] + 4, q[1] - 3) }) }
      drawSunAndDivider(c)
      // bussola
      c.font = '600 12px ' + FONT; c.fillStyle = 'rgba(143,226,255,.85)'; c.textAlign = 'center'
      ;[['N', 0, -1], ['L', 1, 0], ['S', 0, 1], ['O', -1, 0]].forEach(function (l) { var q = P2(l[1] * (RW + 40), 0, l[2] * (RW + 40)); if (q) c.fillText(l[0], q[0], q[1] + 4) })
      c.textAlign = 'left'
    }
    function drawFeedHud(c) {
      var w = CW, h = CH
      if (opts.offline) {
        c.fillStyle = '#05090e'; c.fillRect(0, 0, w, h)
        for (var n = 0; n < 900; n++) { c.fillStyle = 'rgba(180,205,225,' + (Math.random() * 0.2).toFixed(3) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 2, 1) }
        c.fillStyle = 'rgba(255,181,71,.95)'; c.font = '600 ' + Math.round(h / 11) + 'px ' + FONT; c.textAlign = 'center'; c.fillText('SEM SINAL', w / 2, h / 2)
        c.font = '500 ' + Math.round(h / 28) + 'px ' + FONT; c.fillStyle = 'rgba(230,245,255,.8)'; c.fillText(feedCam.id + ' · ÚLTIMO QUADRO HÁ 14 MIN', w / 2, h / 2 + h / 9); c.textAlign = 'left'
        return
      }
      c.font = '600 ' + Math.max(8, Math.round(h / 30)) + 'px ' + FONT
      var drawn = 0; S.det = { cars: 0, peds: 0 }
      ;(W._cars || []).forEach(function (cr) {
        if (drawn > 5) return
        var q = cr.q
        var dep = (q.x - camv.ex) * camv.fx + (q.z - camv.ez) * camv.fz
        if (dep < 8 || dep > 160) return
        var pts = [P2(q.x - 2.2, 0, q.z - 2.2), P2(q.x + 2.2, cr.hh + 0.5, q.z + 2.2), P2(q.x - 2.2, cr.hh + 0.5, q.z + 2.2), P2(q.x + 2.2, 0, q.z - 2.2)]
        if (pts.some(function (p) { return !p })) return
        var x0 = min.apply(null, pts.map(function (p) { return p[0] })), x1 = max.apply(null, pts.map(function (p) { return p[0] })), y0 = min.apply(null, pts.map(function (p) { return p[1] })), y1 = max.apply(null, pts.map(function (p) { return p[1] }))
        if (x1 < 0 || x0 > w || y1 < 0 || y0 > h) return
        drawn++; S.det.cars++
        c.strokeStyle = 'rgba(79,216,255,.95)'; c.lineWidth = 1.2; c.strokeRect(x0, y0, x1 - x0, y1 - y0)
        c.fillStyle = 'rgba(79,216,255,.95)'; c.fillText((cr.big ? 'ONIBUS ' : 'VEICULO ') + (0.82 + (cr.id * 37 % 17) / 100).toFixed(2), x0 + 2, max(10, y0 - 3))
      })
      var pc = 0
      W.peds.forEach(function (p) {
        if (pc > 5) return
        var q = pedPose(W, p, time), dep = (q.x - camv.ex) * camv.fx + (q.z - camv.ez) * camv.fz
        if (dep < 6 || dep > 80) return
        var a = P2(q.x, 0, q.z), b = P2(q.x, 1.8, q.z); if (!a || !b || a[0] < 0 || a[0] > w) return
        pc++; S.det.peds++
        var bw = (a[1] - b[1]) * 0.42
        c.strokeStyle = 'rgba(255,181,71,.95)'; c.lineWidth = 1.2; c.strokeRect(a[0] - bw / 2, b[1], bw, a[1] - b[1])
        c.fillStyle = 'rgba(255,181,71,.95)'; c.fillText('PEDESTRE ' + (0.78 + (p.id * 29 % 20) / 100).toFixed(2), a[0] - bw / 2, max(10, b[1] - 3))
      })
      var fs = Math.max(8, Math.round(h / 28))
      c.font = '500 ' + fs + 'px ' + FONT; c.textAlign = 'left'; c.fillStyle = 'rgba(230,245,255,.95)'
      var ts = Math.floor(time) % 60, tm = (42 + Math.floor(time / 60)) % 60
      c.fillText(feedCam.id + '  ' + feedCam.name.toUpperCase(), 8, fs + 4)
      c.fillText('2026-12-11 21:' + String(tm).padStart(2, '0') + ':' + String(ts).padStart(2, '0') + ' UTC', 8, h - 8)
      c.textAlign = 'right'; c.fillText('FONTE ' + feedCam.src.toUpperCase(), w - 8, h - 8)
      c.fillStyle = (Math.floor(time * 1.4) % 2) ? 'rgba(255,60,90,1)' : 'rgba(255,60,90,.2)'; c.beginPath(); c.arc(w - 14, fs + 1, fs * 0.35, 0, TAU); c.fill(); c.textAlign = 'left'
    }

    /* ----- loop ----- */
    function resize() {
      if (!opts.hud) { var hs = hud.style; hs.position = 'absolute'; hs.left = canvas.offsetLeft + 'px'; hs.top = canvas.offsetTop + 'px'; hs.width = canvas.offsetWidth + 'px'; hs.height = canvas.offsetHeight + 'px' }
      if (feed) { var fw = opts.fw || 480, fh = opts.fh || 270; dpr = 1; CW = fw; CH = fh; if (canvas.width !== fw) { canvas.width = fw; canvas.height = fh; hud.width = fw; hud.height = fh } return }
      dpr = min(opts.dpr || (G.devicePixelRatio || 1), 1.5)
      var w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; hud.width = w; hud.height = h }
      CW = w / dpr; CH = h / dpr
    }
    function step(dt) {
      time += dt
      if (S.scanning) {
        S.scanR += dt * 70
        var emitN = Math.round(dt * 520)
        var NS = sampleData.length / 9
        for (var i = 0; i < emitN && NS; i++) {
          var k = ((Math.random() * NS) | 0) * 9
          if (abs(sampleData[k + 8] - S.scanR) > 18) continue
          var vs = sampleData[k + 3] > 0.5
          rays.push({ x: sampleData[k + 5], y: sampleData[k + 6], z: sampleData[k + 7], vis: vs, c: vs ? riskColor(sampleData[k + 4]) : [140, 170, 190], t0: time, life: vs ? 0.7 : 0.45 })
        }
        if (rays.length > 260) rays.splice(0, rays.length - 260)
        if (S.scanR > RW + 20) { S.scanning = false; S.scanR = 9999; emit(true) }
      }
      if (S.routeOn) { S.routeS += dt / (opts.routeDur || 22); if (S.routeS >= 1) { S.routeS = 1; S.routeOn = false; emit(true) } }
      if (cfg.auto && !dragging && time - userTouched > 3) camG.yaw += dt * 0.06
      var kk = 1 - Math.exp(-dt * 11)
      cam.yaw += (camG.yaw - cam.yaw) * kk; cam.pitch += (camG.pitch - cam.pitch) * kk; cam.dist += (camG.dist - cam.dist) * kk; cam.tx += (camG.tx - cam.tx) * kk; cam.tz += (camG.tz - cam.tz) * kk
      if (cfg.loop && S.ready) { var ph = time % 36; if (ph < dt && !S.scanning) api.scan(); if (ph > 14 && ph < 14 + dt && !S.routeOn) api.route() }
    }
    function emit(force) { var now = (typeof performance !== 'undefined' ? performance.now() : Date.now()); if (!force && now - lastUpdate < 200) return; lastUpdate = now; if (opts.onUpdate) opts.onUpdate(api.snapshot()) }
    function frame(ts) {
      if (destroyed) return
      raf = G.requestAnimationFrame(frame)
      if (!lastT) lastT = ts
      var dt = min(0.05, (ts - lastT) / 1000); lastT = ts
      if (dt > 0) { fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0 } }
      resize()
      if (!visible) return
      if (feed && Math.floor(ts / 66) === frame.last) return
      frame.last = Math.floor(ts / 66)
      step(dt); drawFrame(); drawHud(); emit(false)
    }
    /* ----- interação ----- */
    function ptr(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (CW / r.width), (e.clientY - r.top) * (CH / r.height)] }
    function ground(px, py) { setupCam(); var x = (px - camv.cx) / camv.fpx, y = -(py - camv.cy) / camv.fpx; var dx = camv.fx + camv.rx * x + camv.ux * y, dy = camv.fy + camv.ry * x + camv.uy * y, dz = camv.fz + camv.rz * x + camv.uz * y; if (dy >= -1e-6) return null; var t = -camv.ey / dy; return [camv.ex + dx * t, camv.ez + dz * t] }
    var onDown = function (e) {
      if (!cfg.drag || feed) return
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }
      var ks = Object.keys(ptrs)
      if (ks.length === 2) { pinch = { d: Math.hypot(ptrs[ks[0]].x - ptrs[ks[1]].x, ptrs[ks[0]].y - ptrs[ks[1]].y) || 1, dist: camG.dist }; dragging = null; return }
      var p = ptr(e)
      dragging = { x: p[0], y: p[1], moved: 0, yaw: camG.yaw, pitch: camG.pitch, tx: camG.tx, tz: camG.tz, pan: e.button === 2 || e.button === 1 || e.shiftKey }
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId)
      userTouched = time
      canvas.style.cursor = dragging.pan ? 'move' : 'grabbing'
    }
    var onMove = function (e) {
      if (ptrs[e.pointerId]) { ptrs[e.pointerId].x = e.clientX; ptrs[e.pointerId].y = e.clientY }
      if (pinch) { var kk2 = Object.keys(ptrs); if (kk2.length >= 2) { var dd = Math.hypot(ptrs[kk2[0]].x - ptrs[kk2[1]].x, ptrs[kk2[0]].y - ptrs[kk2[1]].y) || 1; camG.dist = clamp(pinch.dist * pinch.d / dd, 110, 1500); userTouched = time } return }
      if (!dragging) return
      var p = ptr(e), dx = p[0] - dragging.x, dy = p[1] - dragging.y
      dragging.moved = max(dragging.moved, abs(dx) + abs(dy))
      if (dragging.pan) {
        var sc = cam.dist * 0.0017, fl = hyp(camv.fx, camv.fz) || 1, fx = camv.fx / fl, fz = camv.fz / fl
        camG.tx = dragging.tx - camv.rx * dx * sc + fx * dy * sc * -1
        camG.tz = dragging.tz - camv.rz * dx * sc + fz * dy * sc * -1
        var r0 = hyp(camG.tx, camG.tz), lim = RW * 0.85; if (r0 > lim) { camG.tx *= lim / r0; camG.tz *= lim / r0 }
      } else {
        camG.yaw = dragging.yaw - dx * 0.0055
        camG.pitch = clamp(dragging.pitch + dy * 0.0035, 0.18, 1.5)
      }
      userTouched = time
    }
    var onUp = function (e) {
      delete ptrs[e.pointerId]
      if (pinch) { if (Object.keys(ptrs).length < 2) pinch = null; return }
      if (!dragging) return
      var moved = dragging.moved, pan = dragging.pan, p = ptr(e)
      dragging = null; canvas.style.cursor = cfg.pick ? 'crosshair' : 'grab'
      if (moved < 4 && cfg.pick && !pan && e.button === 0) { var g = ground(p[0], p[1]); if (g && hyp(g[0], g[1]) < RW - 30) api.setTarget(g[0], g[1]) }
    }
    var onWheel = function (e) {
      if (!cfg.wheel) return
      e.preventDefault()
      var f = Math.exp(clamp(e.deltaY, -240, 240) * 0.0012), nd = clamp(camG.dist * f, 110, 1500)
      if (f < 1) { var p = ptr(e), g = ground(p[0], p[1]); if (g) { var k = (1 - nd / camG.dist) * 0.9; camG.tx += (g[0] - camG.tx) * k; camG.tz += (g[1] - camG.tz) * k } }
      camG.dist = nd
      var r0 = hyp(camG.tx, camG.tz), lim = RW * 0.85; if (r0 > lim) { camG.tx *= lim / r0; camG.tz *= lim / r0 }
      userTouched = time
    }
    var onCtx = function (e) { if (cfg.drag && !feed) e.preventDefault() }
    var ptrs = {}, pinch = null
    if (!feed && !cfg.drag && !cfg.pick) {
      canvas.setAttribute('aria-hidden', 'true')
    } else if (!feed) {
      if (!canvas.hasAttribute('tabindex')) canvas.setAttribute('tabindex', '0')
      canvas.setAttribute('role', 'application')
      if (!canvas.getAttribute('aria-label')) canvas.setAttribute('aria-label', 'Cena 3D. Setas giram a câmera, mais e menos aproximam, Enter inicia a varredura.')
    }
    var onKey = function (e) {
      if (feed || !cfg.drag) return
      var k = e.key, used = true
      if (k === 'ArrowLeft') camG.yaw -= 0.12
      else if (k === 'ArrowRight') camG.yaw += 0.12
      else if (k === 'ArrowUp') camG.pitch = clamp(camG.pitch - 0.08, 0.18, 1.5)
      else if (k === 'ArrowDown') camG.pitch = clamp(camG.pitch + 0.08, 0.18, 1.5)
      else if (k === '+' || k === '=') camG.dist = clamp(camG.dist * 0.88, 110, 1500)
      else if (k === '-' || k === '_') camG.dist = clamp(camG.dist * 1.14, 110, 1500)
      else if (k === 'Enter' || k === ' ') api.scan()
      else if (k === 'Home') { camG.yaw = 0.6; camG.pitch = 0.62; camG.dist = 900 }
      else used = false
      if (used) { e.preventDefault(); userTouched = time }
    }
    canvas.addEventListener('keydown', onKey)
    canvas.style.touchAction = (cfg.drag || cfg.pick) && !feed ? 'none' : 'pan-y'
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('contextmenu', onCtx)
    var io = null
    if (G.IntersectionObserver) { io = new G.IntersectionObserver(function (en) { visible = en[0].isIntersecting }); io.observe(canvas) }

    var api = {
      version: '0.7.0',
      snapshot: function () {
        return { ready: S.ready, busy: S.busy, scanning: S.scanning, scanP: S.scanning ? clamp(S.scanR / RW, 0, 1) : (S.scanR >= 9000 ? 1 : 0), agg: S.agg, baseAgg: S.baseAgg, sel: S.sel, routeOn: S.routeOn, routeS: S.routeS, routeE: S.routeE || 0,
          vantages: S.vantages.map(function (v) { return { i: v.i, id: v.id, loc: v.loc, dist: v.dist, alt: v.alt, los: v.los, p: v.p, color: v.color } }),
          curve: S.curve, peak: S.peak, hours: S.hours, sunEl: SUNEL, sun: CC.sunPosition(hour), hour: hour, compare: S.compare, comparePos: S.comparePos, cmp: cmpSnap ? { before: cmpSnap.before.agg, after: cmpSnap.after.agg } : null, loading: S.loading, error: S.error, mode: workerMode, mitig: S.mitig, stats: S.stats, det: S.det || { cars: 0, peds: 0 }, cam: feedCam ? feedCam.id : '', fps: fps, T: { x: T.x, z: T.z }, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, time: time, routeB: RB, routeLen: RLEN, place: CITY.name }
      },
      setLayer: function (k, v) { layers[k] = !!v }, layer: function (k) { return layers[k] },
      select: function (i) { S.sel = i; userTouched = time; emit(true) },
      setHour: function (h) { hour = h; clearTimeout(hourTimer); hourTimer = setTimeout(function () { requestCompute() }, 160); emit(true) },
      setCompare: function (on) { S.compare = !!on; if (S.ready) requestCompute() },
      setComparePos: function (p) { S.comparePos = clamp(p, 0.04, 0.96) },
      setCam: function (o) { for (var k in o) camG[k] = o[k]; if (o.fov) cam.fov = o.fov; userTouched = time },
      scan: function () { S.scanR = 0; S.scanning = true; rays.length = 0; emit(true) },
      route: function () { S.routeS = 0; S.routeOn = true; emit(true) }, stopRoute: function () { S.routeOn = false; emit(true) },
      setRouteS: function (s) { S.routeS = clamp(s, 0, 1); S.routeOn = false; var p = routeAt(S.routeS); S.routeE = exposureAt(p[0], p[1]).e; emit(true) },
      setTarget: function (x, z) {
        T.x = x; T.z = z; S.scanR = 0; S.routeOn = false; S.routeS = 0; S.baseAgg = null
        camG.tx = x * 0.6; camG.tz = z * 0.6
        W.cams.forEach(function (c) { c.lx = x; c.lz = z })
        requestCompute(function () { api.scan() })
      },
      setMitig: function (id, on) {
        S.mitig[id] = !!on
        if (S.baseAgg == null && on) S.baseAgg = S.agg
        var keep = S.baseAgg
        requestCompute(function () { S.baseAgg = (S.mitig.screen || S.mitig.canopy || S.mitig.vehicle) ? keep : null; emit(true) })
      },
      evaluateMitigations: function () {
        return new Promise(function (resolve) {
          post({ type: 'evaluate', target: { x: T.x, z: T.z }, hour: hour, fallbackRoute: W.route }, function (r) { resolve(r || {}) })
        })
      },
      setPins: function (arr, sel) { pins = arr || []; pinSel = sel == null ? -1 : sel },
      setFeedCam: function (id) { var c = W.cams.filter(function (x) { return x.id === id })[0]; if (c) feedCam = c; opts.offline = id === 'CAM-06' },
      renderStill: function (sec, dt) { resize(); var n = Math.round(sec / (dt || 0.05)); for (var i = 0; i < n; i++) step(dt || 0.05); drawFrame(); drawHud() },
      destroy: function () { destroyed = true; G.cancelAnimationFrame(raf); if (io) io.disconnect(); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('keydown', onKey); if (worker) worker.terminate(); canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', onCtx) },
      cams: W.cams
    }
    // cameras: posicoes com linha de visada livre para a entrada
    if (!W.cams.length) {
      rebuildGrid()
      var cs = [], chosen0 = 0, names = ['Via principal, sentido oeste', 'Via principal, calçada sul', 'Cruzamento norte', 'Faixa de pedestres', 'Poste alto, interseção', 'Calçada oposta'], srcs = ['CET (tráfego)', 'CET (tráfego)', 'Concessionária', 'Prefeitura', 'Prefeitura', 'Privada (convênio)']
      var cand = [], sx0 = 0, sz0 = 0, bd0 = 1e9
      W.edges.forEach(function (e) { var d = hyp((e.x1 + e.x2) / 2 - T.x, (e.z1 + e.z2) / 2 - T.z); if (d < bd0) { bd0 = d; sx0 = e.nx; sz0 = e.nz } })
      var LX = T.x + sx0 * 9, LZ = T.z + sz0 * 9
      W.roads.forEach(function (r) {
        if (r.cls < 2 || r.len < 30) return
        for (var s1 = 6; s1 < r.len - 4; s1 += 10) {
          var q = W.pathAt(r.p, s1)
          ;[1, -1].forEach(function (sg) {
            var x = q[0] - q[3] * sg * (r.w / 2 + 2.2), z = q[1] + q[2] * sg * (r.w / 2 + 2.2), y = 8.5
            var dT = hyp(x - T.x, z - T.z); if (dT < 50 || dT > 230) return
            var near = 1e9; W.edges.forEach(function (e) { if (abs(e.x1 - x) > 40 && abs(e.x2 - x) > 40) return; var ex = e.x2 - e.x1, ez = e.z2 - e.z1, t = clamp(((x - e.x1) * ex + (z - e.z1) * ez) / (e.len * e.len), 0, 1), d = hyp(x - (e.x1 + ex * t), z - (e.z1 + ez * t)); if (d < near) near = d })
            if (near < 5) return
            if (los(x, y, z, LX, 2, LZ) >= 0 || los(x, y, z, LX, 8, LZ) >= 0) return
            cand.push({ x: x, y: y, z: z, d: dT, a: Math.atan2(z - T.z, x - T.x), near: near })
          })
        }
      })
      var chosen = [], sectors = {}
      cand.forEach(function (c) { var k = Math.floor(((c.a + PI) / TAU) * 6); var cur = sectors[k]; var sc = abs(c.d - 110) - c.near; if (!cur || sc < cur.sc) sectors[k] = { c: c, sc: sc } })
      Object.keys(sectors).forEach(function (k) { chosen.push(sectors[k].c) })
      cand.sort(function (a, b) { return abs(a.d - 110) - abs(b.d - 110) })
      cand.forEach(function (c) { if (chosen.length >= 6) return; for (var i = 0; i < chosen.length; i++) if (hyp(chosen[i].x - c.x, chosen[i].z - c.z) < 40) return; chosen.push(c) })
      chosen.length = min(chosen.length, 6)
      chosen.forEach(function (c, i) { cs.push({ id: 'CAM-0' + (i + 1), x: c.x, y: c.y, z: c.z, lx: LX, ly: 2, lz: LZ, name: names[i], src: srcs[i] }) })
      while (cs.length < 6) { var i2 = cs.length, q2 = routeAt(i2 / 6); cs.push({ id: 'CAM-0' + (i2 + 1), x: q2[0] + 9, y: 9, z: q2[1], lx: T.x, ly: 2, lz: T.z, name: names[i2], src: srcs[i2] }) }
      W.cams = cs; api.cams = cs
    }
    if (feed) feedCam = opts.camId ? W.cams.filter(function (c) { return c.id === opts.camId })[0] : W.cams[0]
    cam.tx = 0; cam.ty = 15; cam.tz = 0; camG.tx = 0; camG.tz = 0
    S.camsVisible = true
    if (!feed) { startWorker(); requestCompute() } else { S.ready = true; S.loading = false }
    if (!opts.manual) raf = G.requestAnimationFrame(frame)
    return api
  }
  export const Cordon = { create: create, version: '0.7.0' }
