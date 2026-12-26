/* Paints, lights and flies the ASTMUN F-16.
   Jet.start(canvas) once, then Jet.frame(seconds, flight, leave) on every tick:
   flight 0 = standing on its tail over the night deck, 1 = level above the clouds; near 0..1 = sliding in beside the cockpit,
   where the pilot looks over and gives a thumbs up; leave 0..1 = flying out of frame. */
(function () {
  'use strict';
  var T = window.THREE, Jet = window.Jet = { ok: false }, R, scene, cam, rig, mat, pre, glass, plume, canvas, W = 1, H = 1, U, crew = null;
  /* two paint sheets: the whole jet, and the nose and cockpit three times sharper for the close-up */
  var S = 2048, MAIN = { x0: -8.6, p: S / 17.4, q: 1217 / 10.4, zc: 608.5, yc: 1260 + 3.8 * 1217 / 10.4, w: 1 }, FRONT = { x0: 1.4, p: S / 6.3, q: S / 6.3, zc: 439, yc: 1329, w: 2.1 }, M = MAIN;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function sheet() { var c = document.createElement('canvas'); c.width = c.height = S; return c; }
  function tx(x) { return (x - M.x0) * M.p; } function tz(z) { return M.zc + z * M.q; } function ty(y) { return M.yc - y * M.q; }
  function clip(g, map) { g.save(); if (M === FRONT) { g.beginPath(); g.rect(0, map === tz ? 0 : 886, S, map === tz ? 880 : 916); g.clip(); } }
  function poly(g, pts, map, fill) { clip(g, map); poly0(g, pts, map, fill); g.restore(); }
  function poly0(g, pts, map, fill) { g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](tx(p[0]), map(p[1])); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } else g.stroke(); }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function paint(view) {
    M = view || MAIN; var c = sheet(), g = c.getContext('2d'), NAVY = '#12327c', GOLD = '#e0a92a';
    g.fillStyle = '#b9c5d6'; g.fillRect(0, 0, S, S);
    /* darker upper surfaces, soft edged */
    g.save(); g.shadowColor = '#8494ad'; g.shadowBlur = 26; g.fillStyle = '#8494ad';
    poly(g, [[4.7, -.35], [2.2, -.85], [1.2, -1.5], [-.6, -2.7], [-2.95, -2.3], [-3.2, -1.1], [-4.6, -1.2], [-6.9, -1.9], [-7.2, 0], [-6.9, 1.9], [-4.6, 1.2], [-3.2, 1.1], [-2.95, 2.3], [-.6, 2.7], [1.2, 1.5], [2.2, .85], [4.7, .35]], tz, '#8494ad');
    poly(g, [[4.4, .3], [2.4, 1.6], [-6.8, 1.0], [-6.9, .28], [-2, .22], [2.4, .24]], ty, '#8494ad'); g.restore();
    [1, -1].forEach(function (s) {
      function w(a) { return a.map(function (p) { return [p[0], p[1] * s]; }); }
      poly(g, w([[-.3, 3.05], [-.72, 3.62], [-3, 3.1], [-3, 2.5]]), tz, NAVY);
      poly(g, w([[-.22, 2.93], [-.3, 3.03], [-3, 2.47], [-3, 2.36]]), tz, GOLD);
      poly(g, w([[-.74, 3.66], [-.82, 3.76], [-3, 3.27], [-3, 3.14]]), tz, GOLD);
      poly(g, w([[-1, 4.42], [-1, 5.2], [-3.4, 5.2], [-3.4, 4.42]]), tz, NAVY);
      poly(g, w([[-5.4, 2.4], [-5.4, 3], [-7.4, 3], [-7.4, 2.4]]), tz, NAVY); poly(g, w([[-5.2, 2.3], [-5.2, 2.36], [-7.4, 2.36], [-7.4, 2.3]]), tz, GOLD);
      [[.42, '#e30a17'], [.28, '#fff'], [.15, '#e30a17']].forEach(function (r) { g.fillStyle = r[1]; g.beginPath(); g.arc(tx(-1.75), tz(1.85 * s), r[0] * M.p, 0, 7); g.fill(); });
    });
    /* flank line and tail */
    poly(g, [[6.4, .02], [3, .13], [-.5, .12], [-3.2, .42], [-6.7, .5], [-6.7, .2], [-3, .02], [-.5, -.12], [3, -.06]], ty, NAVY);
    poly(g, [[6.2, -.05], [3, -.12], [-.5, -.18], [-3, -.05], [-6.7, .13], [-6.7, .07], [-3, -.11], [-.5, -.24], [3, -.17]], ty, GOLD);
    poly(g, [[-2, .95], [-7.2, .95], [-7.2, 3.8], [-2, 3.8]], ty, NAVY); poly(g, [[-2, .88], [-7.2, .88], [-7.2, .81], [-2, .81]], ty, GOLD); poly(g, [[-2, 3.28], [-7.2, 3.28], [-7.2, 3.19], [-2, 3.19]], ty, GOLD);
    /* weather */
    seed = 7; for (var i = 0; i < 900; i++) { var x = rnd() * S, y = rnd() * 1880, l = 20 + rnd() * 150; g.strokeStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(20,30,55,.06)'; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + rnd() * 3); g.stroke(); }
    if (M === FRONT) { nose(g, NAVY, GOLD); M = MAIN; return c; }
    /* decals live in the strip at the bottom: flag, then the name */
    g.fillStyle = NAVY; g.fillRect(0, 1880, S, 168); g.fillStyle = '#e30a17'; g.fillRect(0, 1900, 222, 148); g.fillStyle = '#fff'; g.beginPath(); g.arc(74, 1974, 37, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(83.2, 1974, 29.6, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (var k = 0; k < 5; k++) { var a = Math.PI + k * 4 * Math.PI / 5; g[k ? 'lineTo' : 'moveTo'](126 + 18.5 * Math.cos(a), 1974 + 18.5 * Math.sin(a)); } g.fill();
    g.fillStyle = '#fff'; g.font = '900 expanded 92px Archivo, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ASTMUN’27', 620, 1978, 740);
    return c;
  }

  /* lettering for the close-up. Written mirrored, because the left side of the jet faces us */
  function nose(g, NAVY, GOLD) {
    function word(t, x, y, h, fill, font, max) { g.save(); g.translate(tx(x), ty(y)); g.scale(-1, 1); g.font = (font || '800 expanded') + ' ' + (h * M.q * 1.38).toFixed(1) + 'px Archivo, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(t, 0, 0, max ? max * M.p : undefined); g.restore(); }
    word('ASTMUN’27', 4.34, .285, .115, NAVY, '900 expanded');
    word('27', 2.05, -.80, .235, GOLD, '900 expanded'); word('27', 2.065, -.788, .235, NAVY, '900 expanded');
    /* rescue arrow */
    g.save(); g.fillStyle = '#e9b820'; poly(g, [[3.02, .33], [3.02, .25], [2.70, .25], [2.70, .21], [2.58, .29], [2.70, .37], [2.70, .33]], ty, '#e9b820'); g.restore(); word('KURTARMA', 2.875, .29, .040, '#10182c', '800 condensed');
    [['DİKKAT', 5.35, .06], ['OKSİJEN', 3.62, .13], ['TOPRAK', 5.05, -.22], ['ELEKTRİK', 2.62, -.02], ['BASMAYINIZ', 1.9, .16], ['YAKIT', 3.3, -.2]].forEach(function (w) { word(w[0], w[1], w[2], .021, 'rgba(18,28,56,.72)', '700 normal'); });
    g.strokeStyle = 'rgba(18,28,56,.45)'; g.lineWidth = 2; [[5.35, .06, .17], [3.62, .13, .2], [5.05, -.22, .18], [2.62, -.02, .22]].forEach(function (b) { g.strokeRect(tx(b[0] - b[2] / 2), ty(b[1] + .024), b[2] * M.p, .048 * M.q); });
  }

  function lines(view) {
    M = view || MAIN; var K = M.w, c = sheet(), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.lineCap = 'round';
    function L(map, w, pts) { clip(g, map); g.lineWidth = w * K; g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](tx(p[0]), map(p[1])); }); g.stroke(); g.restore(); }
    function dots(map, a, b, gap) { var n = Math.round(Math.hypot((b[0] - a[0]), (b[1] - a[1])) / gap); clip(g, map); g.fillStyle = 'rgba(255,255,255,.6)'; for (var i = 0; i <= n; i++) { g.beginPath(); g.arc(tx(mix(a[0], b[0], i / n)), map(mix(a[1], b[1], i / n)), 1.5 * K, 0, 7); g.fill(); } g.restore(); }
    function rect(map, x, y, w, h) { clip(g, map); g.lineWidth = 1.6 * K; g.strokeRect(tx(x), map === tz ? tz(y) : ty(y + h), w * M.p, h * M.q); g.restore(); }
    [6.75, 5.9, 5.25, 4.75, 2.35, 1.5, .6, -.4, -1.5, -2.6, -3.5, -4.4, -5.4, -6.2].forEach(function (x, i) { var r = i < 3 ? .42 : 1.08; L(tz, i % 3 ? 1.6 : 2.6, [[x, -r], [x, r]]); L(ty, i % 3 ? 1.6 : 2.6, [[x, -1.3], [x, .85]]); dots(tz, [x - .06, -r], [x - .06, r], .09); });
    [1, -1].forEach(function (s) {
      function w(a) { return a.map(function (p) { return [p[0], p[1] * s]; }); }
      L(tz, 2.4, w([[2.3, .34], [-6.6, .34]])); L(tz, 1.6, w([[1.4, .72], [-6.4, .66]]));
      L(tz, 3, w([[.95, .95], [-2.02, 4.72]])); L(tz, 3, w([[-2.08, 1.05], [-2.32, 4.55]])); L(tz, 2, w([[-2.08, 1.05], [-2.95, 1.05]])); L(tz, 2, w([[-2.25, 3.55], [-2.95, 3.5]]));
      [1.45, 2.05, 2.75, 3.45, 4.1].forEach(function (z) { var le = 1.6 - 3.32 * (z - .85) / 4; L(tz, 1.5, w([[le - .55, z], [-2.12 - .06 * z, z]])); });
      L(tz, 1.6, w([[.1, 1.1], [-1.5, 4.3]])); L(tz, 1.6, w([[-.85, 1.05], [-1.85, 4.4]])); dots(tz, [.02, 1.1 * s], [-1.56, 4.3 * s], .1); dots(tz, [-2.0, 1.1 * s], [-2.24, 4.5 * s], .1);
      rect(tz, -.6, s > 0 ? 1.55 : -1.85, .42, .3); rect(tz, -1.45, s > 0 ? 2.45 : -2.75, .36, .3); rect(tz, .2, s > 0 ? 1.2 : -1.45, .3, .25);
      L(tz, 2.4, w([[-5.1, .85], [-6.55, 2.7]])); L(tz, 2, w([[-5.7, 1.2], [-6.8, 1.35]])); L(tz, 1.6, w([[4.9, .42], [.2, 1.18]]));
    });
    L(tz, 2, [[1.6, 0], [-5.6, 0]]); g.lineWidth = 2; g.beginPath(); g.arc(tx(-1.0), tz(0), .3 * M.p, 0, 7); g.stroke();
    L(ty, 2.2, [[5.9, .1], [-6.7, .12]]); L(ty, 1.8, [[2.7, -.42], [-6, -.32]]); L(ty, 3, [[-5.62, .75], [-6.28, 3.2]]); L(ty, 2, [[-3.4, 1.15], [-6.4, 1.2]]); L(ty, 1.6, [[-4.4, 2.1], [-6.4, 2.15]]); L(ty, 2.2, [[-3.05, .85], [-5.7, 3.35]]); dots(ty, [-3.2, .9], [-5.7, 3.25], .1); dots(ty, [5.8, .16], [-6.6, .18], .11);
    [[4.95, -.05, .5, .28], [3.2, .2, .62, .24], [1.0, -.05, .5, .3], [-.1, -.5, .7, .28], [-2.2, -.08, .55, .32], [-3.9, -.02, .5, .28], [2.0, -.98, .55, .26], [.4, -.95, .6, .3], [-1.4, -.85, .7, .28]].forEach(function (r) { rect(ty, r[0], r[1], r[2], r[3]); });
    if (M === FRONT) {          // small hatches with fasteners all round, only worth drawing up close
      [[5.12, -.30, .30, .16], [4.05, -.28, .42, .20], [3.05, -.34, .36, .20], [4.62, .02, .22, .12], [2.12, .10, .40, .22], [5.55, .04, .26, .14], [2.95, .02, .30, .14], [1.62, -.30, .40, .22]].forEach(function (r) { rect(ty, r[0], r[1], r[2], r[3]); dots(ty, [r[0] + .02, r[1] + .02], [r[0] + r[2] - .02, r[1] + .02], .05); dots(ty, [r[0] + .02, r[1] + r[3] - .02], [r[0] + r[2] - .02, r[1] + r[3] - .02], .05); });
      L(ty, 1.2, [[5.9, .44], [2.6, .52]]); dots(ty, [5.8, .41], [2.6, .49], .055); dots(ty, [5.8, -.30], [1.6, -.40], .07); L(ty, 1.2, [[5.9, -.27], [1.5, -.37]]);
    }
    M = MAIN; return c;
  }
  function tex(c) { var t = new T.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }

  var OPEN = 'bool opened(vec3 p,float a){float q=(p.x-3.55)/1.6;q*=q;return a<.5&&p.y>.30&&p.x>2.93&&p.x<4.92&&abs(p.z)<.465*sqrt(max(0.,1.-q))-.022;}';
  var VERT = 'attribute vec4 tint;attribute float ao;varying vec3 vP,vN,vO,vW;varying vec4 vT;varying float vA;void main(){vP=position;vO=normal;vT=tint;vA=ao;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
  var FRAG = [
    OPEN, 'uniform sampler2D uPaint,uLines,uPaintF,uLinesF;uniform float uSolid,uGhost,uTime,uGloss,uKind;uniform vec3 uSun;varying vec3 vP,vN,vO,vW;varying vec4 vT;varying float vA;',
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}',
    'vec4 decal(vec4 base,vec2 c,vec2 half_,vec4 r){vec2 q=(vP.xy-c)/half_;if(abs(q.x)>1.||abs(q.y)>1.||abs(vO.z)<.5)return base;float u=(vO.z>0.?q.x:-q.x)*.5+.5;vec2 uv=vec2(r.x+(.012+u*.976)*r.z,r.y+(.02+(q.y*.5+.5)*.96)*r.w);return texture2D(uPaint,uv);}',
    'void main(){if(uKind<.5&&opened(vP,vT.a))discard;',
    ' float k=smoothstep(.40,.60,abs(vO.y)/(abs(vO.y)+abs(vO.z)+.001));',
    ' vec2 top=vec2((vP.x+8.6)/17.4,1.-(vP.z+5.2)/10.4*1217./2048.),side=vec2(top.x,1.-(1260.+(3.8-vP.y)/5.4*632.)/2048.);',
    ' vec4 pt=mix(texture2D(uPaint,side),texture2D(uPaint,top),k);float ln=mix(texture2D(uLines,side).r,texture2D(uLines,top).r,k)*(1.-vT.a);',
    ' if(vP.x>1.55&&uKind<.5){vec2 tf=vec2((vP.x-1.4)/6.3,1.-(439.+vP.z*325.08)/2048.),sf=vec2(tf.x,1.-(1329.-vP.y*325.08)/2048.);float fr=smoothstep(1.55,1.75,vP.x);pt=mix(pt,mix(texture2D(uPaintF,sf),texture2D(uPaintF,tf),k),fr);ln=mix(ln,mix(texture2D(uLinesF,sf).r,texture2D(uLinesF,tf).r,k)*(1.-vT.a),fr);}',
    ' if(vP.y>.7){pt=decal(pt,vec2(-5.72,2.5),vec2(.47,.313),vec4(0.,1.-2048./2048.,222./2048.,148./2048.));pt=decal(pt,vec2(-5.02,1.55),vec2(.98,.19),vec4(240./2048.,0.,760./2048.,148./2048.));}',
    ' vec4 tn=vT;if(uKind>.5&&uKind<1.5){float b=dot(vP,vec3(-.34,.94,0.));float na=smoothstep(.0555,.0565,b)*(1.-smoothstep(.0935,.0945,b)),go=smoothstep(.0985,.0995,b)*(1.-smoothstep(.1075,.1085,b))+smoothstep(.0415,.0425,b)*(1.-smoothstep(.0505,.0515,b));tn.rgb=mix(mix(tn.rgb,vec3(.075,.20,.52),na),vec3(.88,.66,.17),go);vec4 fl=decal(vec4(tn.rgb,1.),vec2(-.092,-.004),vec2(.039,.026),vec4(0.,0.,222./2048.,148./2048.));tn.rgb=fl.rgb;}',
    ' vec3 alb=lin(mix(pt.rgb,tn.rgb,tn.a));alb=mix(alb,vec3(.62,.68,.76),(1.-vT.a)*smoothstep(-.25,-.75,vO.y)*.75);',
    ' vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vW),Hh=normalize(uSun+V),Rf=reflect(-V,N);',
    ' float d=max(dot(N,uSun),0.),nv=max(dot(N,V),0.),nh=max(dot(N,Hh),0.);',
    ' vec3 amb=mix(vec3(.50,.58,.70),vec3(.62,.76,1.02),N.y*.5+.5);vec3 env=mix(vec3(.62,.68,.76),vec3(.34,.52,.86),smoothstep(-.1,.7,Rf.y));env=mix(env,vec3(1.15),exp(-abs(Rf.y+.05)*4.5));',
    ' float F=.035+.55*pow(1.-nv,4.5);vec3 col=alb*(amb*vA*vA*.70+vec3(1.62,1.52,1.36)*d*mix(.45,1.,vA))+(env*F*vA+vec3(1.25,1.2,1.1)*(pow(nh,90.)*.55+pow(nh,16.)*.07)*vA)*uGloss;col+=alb*pow(1.-nv,3.)*.35*step(uGloss,.3);',
    ' if(!gl_FrontFacing&&vT.a<.5&&uKind<.5)col=vec3(.012,.015,.022);if(uKind<.5&&vT.a<.5&&vP.y>.40&&vP.x>2.76&&vP.x<4.95){float q=(vP.x-3.55)/1.6;float in_=smoothstep(.0,.012,.465*sqrt(max(0.,1.-q*q))-.012-abs(vP.z))*smoothstep(2.76,2.775,vP.x);col=mix(col,vec3(.030,.036,.050)*(.6+d),in_);}',
    ' col*=1.-ln*.42;col=1.-exp(-col*1.22);col=mix(col,vec3(.60,.68,.80),.035);col=pow(col,vec3(1./2.2));',
    ' float rim=pow(1.-nv,2.3),band=exp(-pow((fract(vP.x/19.+.5-uTime*.075)-.5)*24.,2.));',
    ' vec3 g=mix(vec3(.34,.60,1.),vec3(.96,.985,1.),clamp(rim*1.35+ln*.6+band*.4,0.,1.));g=mix(g,vT.rgb*1.15,vT.a*step(.8,max(vT.r,vT.g))*step(min(vT.r,min(vT.g,vT.b)),.5));',
    ' float ga=(.13+rim*1.05+ln*(.34+.45*rim)+band*.20)*mix(.62,1.,vA)*uGhost;ga=max(ga,.55*vT.a*step(.8,max(vT.r,vT.g))*step(min(vT.r,min(vT.g,vT.b)),.5)*uGhost);',
    ' gl_FragColor=vec4(mix(g,col,uSolid),mix(min(ga,1.),1.,uSolid));}'].join('\n');
  var GLASS = [
    'uniform float uSolid,uGhost,uNear;varying vec3 vP,vN,vO,vW;varying vec4 vT;varying float vA;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float side=dot(N,V);if(side<0.)N=-N;vec3 Rf=reflect(-V,N);float f=pow(1.-max(dot(N,V),0.),2.5);',
    ' vec3 sky=mix(vec3(.88,.92,.97),vec3(.30,.50,.84),smoothstep(-.05,.85,Rf.y));vec3 c=mix(vec3(.66,.49,.20),sky,.30+.62*f);float sp=pow(max(dot(normalize(V+normalize(vec3(-.35,.85,.45))),N),0.),160.);',
    ' float st=smoothstep(.80,.84,N.y)*(1.-smoothstep(.88,.95,N.y))*step(0.,side)*smoothstep(4.75,4.0,vP.x);c=mix(c,vec3(1.),clamp(st*.5+sp*.8,0.,1.));float a=mix(.32,.105,uNear)+mix(.55,.74,uNear)*f+st*.10+sp*.5;',
    ' gl_FragColor=vec4(mix(mix(vec3(1.,.82,.45),vec3(1.),f),c,uSolid),mix((.10+f*.8)*uGhost,min(a,1.),uSolid));}'].join('\n');
  var VISOR = [
    'uniform float uSolid,uGhost;uniform vec3 uSun;varying vec3 vP,vN,vO,vW;varying vec4 vT;varying float vA;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;vec3 Rf=reflect(-V,N);float nv=max(dot(N,V),0.),F=.07+.93*pow(1.-nv,3.6),y=Rf.y;',
    ' vec3 r=y>0.?mix(vec3(.62,.80,1.),vec3(.05,.17,.55),smoothstep(0.,.60,y)):mix(vec3(.20,.24,.32),vec3(.03,.035,.055),smoothstep(0.,-.42,y));r+=vec3(1.,.97,.90)*exp(-abs(y-.035)*24.)*.95;',
    ' float win=smoothstep(.0,.03,Rf.y-.30)*smoothstep(.0,.03,.62-Rf.y)*smoothstep(.0,.05,Rf.x+.78)*smoothstep(.0,.05,-.18-Rf.x);r+=vec3(.55,.62,.70)*win;',
    ' float h=max(dot(N,normalize(uSun+V)),0.);vec3 col=vec3(.008,.012,.026)+r*(.24+.76*F)+vec3(1.5,1.45,1.3)*(pow(h,420.)*1.6+pow(h,40.)*.10);col=1.-exp(-col*1.35);col=pow(col,vec3(1./2.2));',
    ' float rim=pow(1.-nv,2.3);gl_FragColor=vec4(mix(mix(vec3(.34,.6,1.),vec3(1.),rim),col,uSolid),mix((.16+rim)*uGhost,1.,uSolid));}'].join('\n');
  var FIRE = [
    'uniform float uBurn,uTime,uDay;varying vec2 vUv;float h(float n){return fract(sin(n)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}',
    'void main(){float u=vUv.x,v=(vUv.y-.5)*2.;float fl=.86+.14*ns(uTime*31.+u*5.);float w=mix(.30,.46,u)*(1.-u*.35);float body=exp(-pow(v/w,2.)*2.2)*pow(1.-u,1.25);float core=exp(-pow(v/(w*.42),2.)*2.)*pow(1.-u,2.4);',
    ' float dia=pow(.5+.5*cos(u*46.),4.)*exp(-u*4.2)*exp(-pow(v/(w*.5),2.)*2.);float a=(body*.62+core*.9+dia*.8)*fl*uBurn*smoothstep(0.,.012,u);',
    ' vec3 c=mix(vec3(.50,.30,1.),vec3(1.,.72,.48),clamp(core*1.2+dia,0.,1.));c=mix(c,vec3(1.),clamp(core*1.1+dia*.9,0.,1.));gl_FragColor=vec4(c*a,a*mix(.0,.35,uDay));}'].join('\n');

  Jet.start = function (cv, small) {
    if (!T || !window.buildJet) return false;
    canvas = cv;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    R.setClearColor(0, 0);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(24, 1, 1, 400);
    var j = window.buildJet(T), n = j.body.attributes.position.count, ao = new Float32Array(n).fill(1);
    try { var b = atob(window.JET_AO || ''); if (b.length === n) for (var i = 0; i < n; i++) ao[i] = b.charCodeAt(i) / 255; } catch (e) { }
    j.body.setAttribute('ao', new T.BufferAttribute(ao, 1));
    var gn = j.glass.attributes.position.count; j.glass.setAttribute('tint', new T.BufferAttribute(new Float32Array(gn * 4), 4)); j.glass.setAttribute('ao', new T.BufferAttribute(new Float32Array(gn).fill(1), 1));
    U = { uPaint: { value: tex(paint()) }, uLines: { value: tex(lines()) }, uPaintF: { value: tex(paint(FRONT)) }, uLinesF: { value: tex(lines(FRONT)) }, uGloss: { value: 1 }, uKind: { value: 0 }, uNear: { value: 0 }, uSolid: { value: 0 }, uGhost: { value: 1 }, uTime: { value: 0 }, uSun: { value: new T.Vector3(-.35, .85, .45).normalize() }, uBurn: { value: .4 }, uDay: { value: 0 } };
    mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide });
    pre = new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: OPEN + 'uniform float uKind;varying vec3 vP;varying vec4 vT;void main(){if(uKind<.5&&opened(vP,vT.a))discard;gl_FragColor=vec4(0.);}', side: T.DoubleSide, colorWrite: false });
    rig = new T.Group(); var a = new T.Mesh(j.body, pre), bm = new T.Mesh(j.body, mat); a.renderOrder = 0; bm.renderOrder = 1;
    glass = new T.Mesh(j.glass, new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: GLASS, transparent: true, depthWrite: false, side: T.DoubleSide })); glass.renderOrder = 2;
    plume = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv;void main(){vUv=vec2(1.-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FIRE, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor })); plume.renderOrder = 3;
    rig.add(a, bm, glass, plume); scene.add(rig); try { crew = seat(); } catch (e) { crew = null; }
    if (document.fonts && document.fonts.load) document.fonts.load('900 expanded 92px Archivo').then(function () { U.uPaint.value.image = paint(); U.uPaint.value.needsUpdate = true; U.uPaintF.value.image = paint(FRONT); U.uPaintF.value.needsUpdate = true; }, function () { });
    Jet.ok = true; Jet.small = small; Jet.resize(); return true;
  };
  /* ---------- the pilot ---------- */
  function v3(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function seat() {
    var D = window.PILOT; if (!D) return null;
    var bin = atob(D.data), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf), i, o = 0, sets = {}; for (i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    D.parts.forEach(function (p) {
      var n = p[4], m = p[5], lo = p[6], hi = p[7], q = new Uint16Array(buf.slice(o, o + n * 6)), nn = new Int8Array(buf.slice(o + n * 6, o + n * 9)), sh = u8.slice(o + n * 9, o + n * 10), ix = new Uint16Array(buf.slice(o + n * 10 + p[8], o + n * 10 + p[8] + m * 6)); o += n * 10 + p[8] + m * 6;
      var key = p[1] + ' ' + p[2], g = sets[key] || (sets[key] = { P: [], N: [], C: [], A: [], I: [] }), base = g.P.length / 3;
      for (var i = 0; i < n; i++) { for (var c = 0; c < 3; c++) { g.P.push(lo[c] + (hi[c] - lo[c]) * q[i * 3 + c] / 65535); g.N.push(nn[i * 3 + c] / 127); } g.C.push(p[3][0], p[3][1], p[3][2], 1); g.A.push(sh[i] / 255); }
      for (i = 0; i < ix.length; i++) g.I.push(base + ix[i]);
    });
    var finish = { cloth: [.16, 2], soft: [.5, 2], metal: [1.3, 2], shell: [1, 1] }, mats = {}, C = { salute: 0, sv: 0, look: 0, lv: 0, since: -1, pump: 9 };
    Object.keys(finish).forEach(function (k) { var u = {}; for (var n in U) u[n] = U[n]; u.uGloss = { value: finish[k][0] }; u.uKind = { value: finish[k][1] }; mats[k] = [new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide }), new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', side: T.DoubleSide, colorWrite: false })]; });
    mats.visor = [new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: VISOR, transparent: true, side: T.DoubleSide }), mats.soft[1]];
    ['body', 'head', 'upper', 'fore', 'hand'].forEach(function (j) { C[j] = new T.Group(); rig.add(C[j]); });
    /* on the dark cover he is see-through and a few pixels tall: a rough copy with every 2 cm merged does the job for a fraction of the work */
    function rough(g, s) {
      var o = { P: [], N: [], C: [], A: [], I: [] }, seen = {}, to = [], i, c, k, n = g.P.length / 3;
      for (i = 0; i < n; i++) { k = Math.round(g.P[i * 3] / s) + ',' + Math.round(g.P[i * 3 + 1] / s) + ',' + Math.round(g.P[i * 3 + 2] / s); if (!(k in seen)) { seen[k] = o.P.length / 3; for (c = 0; c < 3; c++) { o.P.push(g.P[i * 3 + c]); o.N.push(0); } for (c = 0; c < 4; c++) o.C.push(g.C[i * 4 + c]); o.A.push(g.A[i]); } to[i] = seen[k]; for (c = 0; c < 3; c++) o.N[to[i] * 3 + c] += g.N[i * 3 + c]; }
      for (i = 0; i < g.I.length; i += 3) { var a = to[g.I[i]], b = to[g.I[i + 1]], d = to[g.I[i + 2]]; if (a !== b && b !== d && a !== d) o.I.push(a, b, d); }
      return o;
    }
    C.far = []; var ROUGH = .022;
    function shape(g) { var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(g.P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.N, 3)); geo.setAttribute('tint', new T.Float32BufferAttribute(g.C, 4)); geo.setAttribute('ao', new T.Float32BufferAttribute(g.A, 1)); geo.setIndex(g.I); return geo; }
    function add(node, g, kind, lone) { var geo = shape(g), a = new T.Mesh(geo, mats[kind][1]), b = new T.Mesh(geo, mats[kind][0]); a.renderOrder = 0; b.renderOrder = 1; a.frustumCulled = b.frustumCulled = false; node.add(a, b); C.far.push({ a: a, b: b, fine: geo, rough: lone ? null : shape(rough(g, ROUGH)) }); return geo; }
    Object.keys(sets).forEach(function (k) { k = k.split(' '); add(C[k[0]], sets[k.join(' ')], k[1]); });
    C.head.children.forEach(function (m) { m.position.set(.025, .135, 0); }); C.head.position.set(3.345, .830, 0);
    /* oxygen hose: a ribbed tube that follows the mask */
    var RN = 46, SN = 9, h = { P: new Array(RN * SN * 3).fill(0), N: new Array(RN * SN * 3).fill(0), C: [], A: [], I: [] }; for (i = 0; i < RN * SN; i++) { h.C.push(.12, .14, .165, 1); h.A.push(.82); } for (i = 0; i < RN - 1; i++) for (var j = 0; j < SN - 1; j++) { var a = i * SN + j; h.I.push(a, a + SN, a + 1, a + 1, a + SN, a + SN + 1); }
    C.hose = add(C.body, h, 'soft', true); C.hose.RN = RN; C.hose.SN = SN; return C;
  }
  var UP = { a: [.855, .315, -.412], b: [.87, .48, .10], c: [.945, .16, -.285], d: [-.08, 1, 0] }, REST = { a: [.50, -.84, -.22], b: [.93, -.30, .12], c: [.90, -.40, .10], d: [0, .5, -.85] }, bx, by, bz, bm4;
  function aim(node, from, d, up) { bx.copy(d).normalize(); by.copy(up).addScaledVector(bx, -up.dot(bx)).normalize(); bz.crossVectors(bx, by); bm4.makeBasis(bx, by, bz); node.position.copy(from); node.quaternion.setFromRotationMatrix(bm4); }
  function pose(t, dt, near, still) {
    var C = crew; if (!C) return; if (!bx) { bx = new T.Vector3(); by = new T.Vector3(); bz = new T.Vector3(); bm4 = new T.Matrix4(); }
    var fine = near > .004 || U.uSolid.value > 0; if (fine !== C.fine) { C.fine = fine; C.far.forEach(function (m) { m.a.visible = m.b.visible = fine || !!m.rough; m.a.geometry = m.b.geometry = fine || !m.rough ? m.fine : m.rough; }); }
    var want = near > .60 ? 1 : 0; if (want && C.since < 0) C.since = 0; if (!want) C.since = -1; if (C.since >= 0) C.since += dt; C.pump += dt; if (C.since > 6.5) { C.since = 1; C.pump = 0; }
    if (still) { C.salute = want; C.look = near > .3 ? 1 : 0; } else for (var n = 3; n--;) { C.sv += ((want - C.salute) * 95 - C.sv * 10.5) * dt / 3; C.salute += C.sv * dt / 3; C.lv += (((near > .22 ? 1 : 0) - C.look) * 46 - C.lv * 11) * dt / 3; C.look += C.lv * dt / 3; }
    var k = C.salute, beat = still ? 0 : (C.since > .55 ? .030 * Math.exp(-(C.since - .55) * 2.1) * Math.sin((C.since - .55) * 12.5) : 0) + .024 * Math.exp(-C.pump * 2.3) * Math.sin(C.pump * 13);
    function dir(n) { return v3(REST[n]).lerp(v3(UP[n]), k); }
    var sh = v3([3.262, .655, -.205]), d1 = dir('a').normalize(), d2 = dir('b').normalize(), up = new T.Vector3(0, 1, 0); d2.y += beat * 3.2; d2.normalize();
    var el = sh.clone().addScaledVector(d1, .275), wr = el.clone().addScaledVector(d2, .240), d3 = dir('c'); if (!still) d3.y += Math.sin(t * 1.7) * .018;
    aim(C.upper, sh, d1, up); aim(C.fore, el, d2, up); aim(C.hand, wr, d3, dir('d'));
    var yaw = C.look * 1.04 + (still ? 0 : (1 - C.look) * Math.sin(t * .6) * .35 + Math.sin(t * 1.3) * .025), nod = (still ? 0 : beat * 2.2 + Math.sin(t * .9) * .015) - .03;
    C.head.quaternion.setFromAxisAngle(ey, yaw).multiply(new T.Quaternion().setFromAxisAngle(ez, nod)); C.head.updateMatrix();
    if (!fine) return;
    /* hose, from the mask to the left strap */
    var m = C.head.matrix, p0 = new T.Vector3(.175, -.030, -.010).applyMatrix4(m), p1 = new T.Vector3(.168, -.105, -.014).applyMatrix4(m), p3 = v3([3.385, .565, -.105]), p2 = v3([3.425, .655, -.135]).lerp(p1, .30), cv = new T.CatmullRomCurve3([p0, p1, p2, p3]), P = C.hose.attributes.position, N = C.hose.attributes.normal, RN = C.hose.RN, SN = C.hose.SN, q = new T.Vector3(), tg = new T.Vector3(), s1 = new T.Vector3(), s2 = new T.Vector3(), ref = v3([.3, .2, 1]).normalize();
    for (var i = 0; i < RN; i++) { var u = i / (RN - 1); cv.getPoint(u, q); cv.getTangent(u, tg); s1.crossVectors(tg, ref).normalize(); s2.crossVectors(tg, s1); var r = .0150 + .0022 * (i % 2); for (var j = 0; j < SN; j++) { var a = j / (SN - 1) * Math.PI * 2, x = s1.x * Math.cos(a) + s2.x * Math.sin(a), y = s1.y * Math.cos(a) + s2.y * Math.sin(a), z = s1.z * Math.cos(a) + s2.z * Math.sin(a), o = i * SN + j; P.setXYZ(o, q.x + x * r, q.y + y * r, q.z + z * r); N.setXYZ(o, x, y, z); } }
    P.needsUpdate = N.needsUpdate = true;
  }
  Jet.salute = function () { if (crew) { crew.pump = 0; } };       // one more thumbs up, on click

  Jet.resize = function () {
    if (!Jet.ok) return; W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, W * H > 1.6e6 ? 1.35 : 1.75, sharp)); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = 24; cam.near = 1; cam.far = 400; cam.position.set(0, 0, 60); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  };
  var sharp = 9, late = 0, spin = .6, spinV = 0, mx = 0, my = 0, ax = 0, ay = 0, avx = 0, avy = 0, lastT = 0, qz, qy, qx, ex, ey, ez;
  Jet.point = function (x, y) { mx = x; my = y; };               // -1..1 across the screen
  Jet.twist = function (v) { spinV += v; };                       // drag to roll
  Jet.frame = function (t, f, leave, still, near) {
    if (!Jet.ok) return; var gap = t - lastT, dt = clamp(gap, 0, .05); lastT = t;
    if (gap > .040 && gap < .25) late++; else late = Math.max(0, late - 2); if (late > 40 && sharp > 1) { sharp = sharp > 1.3 ? 1.3 : 1; late = 0; Jet.resize(); }      // a weak phone keeps moving and gives up some sharpness instead
    near = near || 0; var nr = ease(0, 1, near);
    if (!qz) { qz = new T.Quaternion(); qy = new T.Quaternion(); qx = new T.Quaternion(); ex = new T.Vector3(1, 0, 0); ey = new T.Vector3(0, 1, 0); ez = new T.Vector3(0, 0, 1); }
    /* springy lean toward the pointer */
    avx += ((mx - ax) * 46 - avx * 7) * dt; ax += avx * dt; avy += ((my - ay) * 46 - avy * 7) * dt; ay += avy * dt;
    var climb = ease(.10, .52, f), over = ease(.46, .80, f), tall = W / H < .8;
    if (!still) { spinV *= Math.exp(-dt * 1.9); spin += (dt * (.36 + 3.1 * ease(.1, .3, f) * (1 - ease(.36, .56, f))) + spinV * dt * 60) * (1 - over); }
    var vh = 2 * 60 * Math.tan(12 * Math.PI / 180), vw = vh * cam.aspect;
    var s0 = Math.min(.90 * vh, 1.50 * vw) / 16, s1 = (tall ? .84 : Math.min(.60, .95 * vh / vw)) * vw / 16;
    var sc = mix(s0, s1, over) * (1 - .16 * climb * (1 - over));
    var home = -.2 + Math.round((spin + .2) / (2 * Math.PI)) * 2 * Math.PI, roll = mix(spin, home - .12, over) + (still ? 0 : Math.sin(t * .9) * .05 * over) + ax * .22 * over;
    var th = mix(Math.PI / 2, .05, over) + (still ? 0 : Math.sin(t * .7) * .018) - ay * .07, yaw = Math.PI + mix(.10, .36, over) + ax * mix(.28, .16, over);
    qz.setFromAxisAngle(ez, -th + (still ? 0 : ax * .05 * (1 - over))); qy.setFromAxisAngle(ey, yaw); qx.setFromAxisAngle(ex, roll);
    /* close-up: about 3.9 metres of jet across a laptop, 1.9 on a phone */
    var sn = vw / (tall ? 1.95 : clamp(3.9 * (vw / vh) / 1.78, 2.9, 4.4)); sc = Math.exp(mix(Math.log(sc), Math.log(sn), nr)); if (!still) { th += nr * Math.sin(t * .55) * .010; roll += nr * Math.sin(t * .8 + 1) * .018; } yaw -= nr * .06;
    qz.setFromAxisAngle(ez, -th + (still ? 0 : ax * .05 * (1 - over))); qy.setFromAxisAngle(ey, yaw); qx.setFromAxisAngle(ex, roll);
    rig.quaternion.copy(qz).multiply(qy).multiply(qx); rig.scale.setScalar(sc);
    /* step the camera back as we close in, so the near wing does not balloon */
    var far = mix(60, 300, nr); if (Math.abs(far - cam.position.z) > .01) { cam.position.z = far; cam.fov = 2 * Math.atan(vh / 2 / far) * 180 / Math.PI; cam.near = Math.max(1, far - 130); cam.far = far + 340; cam.updateProjectionMatrix(); }
    var fx = mix(.5, tall ? .5 : .665, over), fy = mix(tall ? .44 : .47, tall ? .66 : .60, over) - .10 * Math.sin(climb * Math.PI) + (still ? 0 : Math.sin(t * .8) * .008), shake = still ? 0 : climb * (1 - over) * .0035;
    fx = mix(fx, tall ? .52 : H < 520 ? .725 : .635, nr); fy = mix(fy, tall ? .615 : .640, nr) + (still ? 0 : nr * (Math.sin(t * .62) * .008 + Math.sin(t * 1.07) * .004));
    var l = leave * leave * (1.9 - .9 * leave); fx -= l * (1.35 + nr * 3.6); fy -= l * .10;
    fx += Math.sin(t * 61) * shake; fy += Math.cos(t * 53) * shake;
    /* centre the body, not the nose probe */
    rig.position.set((fx - .5) * vw, (.5 - fy) * vh, 0); var off = new T.Vector3(mix(.35, 3.52, nr), .86 * nr, -.10 * nr).multiplyScalar(-sc).applyQuaternion(rig.quaternion); rig.position.add(off);
    U.uSolid.value = ease(.40, .60, f); U.uGhost.value = mix(.80, 1, climb); U.uTime.value = still ? 2.2 : t; U.uDay.value = over; U.uNear.value = nr; pose(t, dt, near, still);
    var burn = mix(.42, 1, ease(.07, .2, f)) * mix(1, .62, over) + l * .5; U.uBurn.value = burn;
    var len = mix(3.2, 8.5, ease(.07, .26, f)) * mix(1, .62, over); plume.scale.set(len, 1.9, 1); plume.position.set(-7.5 - len / 2, 0, 0);
    /* turn the flame card to face the camera */
    var v = new T.Vector3().subVectors(cam.position, rig.position).applyQuaternion(rig.quaternion.clone().conjugate()); plume.rotation.set(Math.atan2(-v.y, v.z), 0, 0);
    R.render(scene, cam);
  };
})();
