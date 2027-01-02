// The world map, shared by the server and the page: the same numbers decide a
// march and draw it. One district is SIZE by SIZE cells.
import {moonRoad} from "./moon.mjs";
export const SIZE=200,CELL_MS=10000,DAY=86400000,HOUR=3600000,ENERGY=10,MIN_MARCH=3;
// A newcomer is settled GAP cells away from the others when there is room; players may move side by side; a district holds CAPACITY of them.
export const GAP=4,CAPACITY=1000;
// Ore has a count of its own, so hides and meat never take its place; items are all the other materials.
export const DAILY=Object.freeze({gold:500,wood:800,items:20,ore:20});
const minute=60000;
// work = time on the spot, rest = how long a place of the first map stays closed.
// Loot: a fixed find plus a share per carried load; head = gold for every warrior sent; materials: one piece per that many loads.
// The levels at which a lair gets its next look on the map; before the first of them it is a camp of tents.
export const LOOKS=Object.freeze([2,4,6,8,10]);
export const KINDS=Object.freeze({
 mine:{work:40*minute,rest:HOUR,head:3,gold:[0,0],wood:[0,0],materials:{ore:25},fight:false},
 wood:{work:40*minute,rest:HOUR,gold:[0,0],wood:[15,.5],materials:{},fight:false},
 beast:{work:5*minute,rest:HOUR,gold:[5,.1],wood:[0,0],materials:{meat:10,hide:15,claw:25},fight:true,energy:ENERGY},
 ruins:{work:20*minute,rest:3*HOUR,gold:[10,.2],wood:[0,0],materials:{hide:25,bone:25},fight:true},
 vault:{work:2*HOUR,rest:6*HOUR,gold:[25,.4],wood:[0,0],materials:{fang:30,essence:120},fight:true}
});
export const NEED=Object.freeze([0,25,60,140,320]),RICH=Object.freeze([0,1,1.25,1.6,2]);
export const at=cell=>({x:cell%SIZE,y:Math.floor(cell/SIZE)});
const ring=cell=>{const {x,y}=at(cell);return Math.min(x,y,SIZE-1-x,SIZE-1-y);};
// Quiet edge where players live, wild belt, and the red heart of the map.
export const GREEN=SIZE/4,RED=SIZE*3/8,HALF=SIZE/2;
export const zone=cell=>{const r=ring(cell);return r<GREEN?"green":r<RED?"yellow":"red";};
export const isCell=n=>Number.isInteger(n)&&n>=0&&n<SIZE*SIZE;
export const near=(a,b)=>{const p=at(a),q=at(b);return Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));};
// The palace stands exactly in the middle, on six by four cells; roads lead to PALACE.cell.
const MIDDLE=[HALF-1,HALF].flatMap(y=>[y*SIZE+HALF-1,y*SIZE+HALF]);
export const PALACE=Object.freeze({cell:MIDDLE[0],wide:6,deep:4,cells:Object.freeze(Array.from({length:24},(_,i)=>(HALF-2+Math.floor(i/6))*SIZE+HALF-3+i%6))});
// The land under its walls: ten by ten cells. Nobody settles and nothing is hunted there.
export const YARD=Object.freeze({x:HALF-5,y:HALF-5,size:10});
const atYard=(cell,more=0)=>{const {x,y}=at(cell);return x>=YARD.x-more&&y>=YARD.y-more&&x<YARD.x+YARD.size+more&&y<YARD.y+YARD.size+more;};
export const inYard=cell=>isCell(cell)&&atYard(cell);
// The world boss covers three by three cells and wakes on the next of these four spots every round.
export const BOSS_SPOTS=Object.freeze([[86,87],[113,85],[85,113],[114,114]].map(([x,y])=>y*SIZE+x));
export const bossCell=n=>BOSS_SPOTS[n%BOSS_SPOTS.length];
export const bossCells=cell=>[-SIZE,0,SIZE].flatMap(d=>[cell+d-1,cell+d,cell+d+1]);
// The land is made of square sectors, and every sector lies in one belt only.
// Each is drawn from its own number when it is needed, so nobody has to keep or
// send forty thousand cells. Changing a seed or a count moves mountains under homes.
export const SECTOR=25,ACROSS=SIZE/SECTOR,SECTORS=ACROSS*ACROSS;
export const sectorOf=cell=>Math.floor(at(cell).y/SECTOR)*ACROSS+Math.floor(at(cell).x/SECTOR);
const corner=sector=>Math.floor(sector/ACROSS)*SECTOR*SIZE+sector%ACROSS*SECTOR;
const belt=sector=>zone(corner(sector)+12*SIZE+12);
// Kinds are mixed evenly, so the first few places of a sector are all different.
const mix=want=>{const kinds=Object.entries(want),all=kinds.reduce((n,k)=>n+k[1],0),used=kinds.map(()=>0);
 return Array.from({length:all},(_,i)=>{let best=0;kinds.forEach(([,n],k)=>{if(n*(i+1)/all-used[k]>kinds[best][1]*(i+1)/all-used[best]+1e-9)best=k;});used[best]++;return kinds[best][0];});};
export const SLOTS=Object.freeze({
 green:mix({beast:9,mine:7,wood:7,ruins:4}),yellow:mix({beast:9,vault:8,mine:5,wood:5,ruins:3}),red:mix({vault:12,beast:10,mine:6,wood:4,ruins:4})});
const HILLS={green:8,yellow:8,red:5},GROUPS=4,share=(all,g)=>Math.ceil((all-g)/GROUPS);
// Places that stood on a road, a bridge or the way to the palace, each with the free cell beside the road where
// it stands now. Made by docs/clan-empire/roads.mjs, do not edit by hand: "from.to" in base 36.
const ASIDE=new Map(/*aside*/"62.h4 20d.2be sb.xv 2bg.2bh 1jz.1k0 2s6.2xp 1v7.1pm 13c.13d 190.18z 3em.3en 1js.1e6 142.yi ye.su 1qo.1l4 d3.7j o3.o2 2d9.2of 1le.1qy tt.zd 3ld.3l9 78.77 1qu.1qt 2u6.2u5 tz.of 1xe.1xd 1ra.1wu 28i.307 1av.1aw 1rm.1x7 3b8.304 d8.7o zs.zt op.j5 3lx.3gd 1ly.1lx 2p1.2p2 1lu.1x0 7v.7w uc.ub 36i.36j 1s8.1xq 2pp.2po 1xn.1xm 2vf.30x 2ut.30e 166.1mt 10g.160 3bt.3my 233.232 eg.8x 1bs.1bv 15x.15y 2kb.2er 3mr.3mq 3i5.3np 36x.36w 2f0.2f1 1nb.1hr 3c9.36p 318.2vo 99.et 1hl.1c0 2ex.2ew 3j1.3ol 3o7.3o6 l7.fn 1d0.1cz qf.9t 3d2.3io 2g1.2r4 2wf.2qv 1cv.17a 1tl.1o1 2lg.2lf qo.l4 1o4.1il 2r6.2r7 3ow.3oy ri.rg gf.gg 2m6.2m7 am.ao 204.25n 2m0.2m1 25j.25i 1zr.1zt 17w.17v 2b9.2ba 1ug.1uf 2ri.2ly 1j6.1j7 2x9.2xb 384.383 60t.5k7 6t1.6ni 5pv.612 6c0.66g 5ki.5ey 6n4.6sm 7fn.7a2 5a8.5fs 5ky.5fe 5a2.5a3 4ta.4yu 6th.6tg 46v.4cd 4hz.4i0 5qa.61h 5qe.5qd 673.674 5l4.5fk 4nh.4yl 6j6.6j5 67w.67x 5r3.5lj 7gd.7at 4o3.4cz 5wj.5qz 4d7.4d8 4dk.4dl 75j.75k 420.421 6jd.6jb 4zf.550 7gl.75h 6u9.6u8 4dg.4dh 5bg.5bh 4uo.55q 6dw.6jg 5gy.5s0 4jm.4e3 50c.4e5 62s.5x8 709.708 48q.4e7 5hn.5ho 76k.76l 4k8.4pv 43i.491 4vd.56e 4va.56c 6ey.69d 69i.69h 7by.7bz 71d.76x 4jz.4k0 4et.499 4vi.4pz 44e.49y 51i.4vy 6qk.71o 4qo.4w9 7cz.7cy 4ff.4fe 5z3.5tj 647.646 5ch.5i1 71z.720 5t3.5t2 5to.5o4 5cr.5ib 7cp.7cq 7dx.7jh 7je.7du 4lc.4ld 6g8.6lt 5d6.5d5 7iz.7iy 5tv.5tw 6m5.6rp 4lx.4rg 7dn.7j7 72a.77s 72e.77x 4a9.4a8 5jk.5e0 6me.6gt 5un.5uo 664.663 7jo.7jp 6sa.73g a16.a15 a76.a1m ba4.ate ai5.anp 7w7.7w6 81y.81z 9ab.9ac 87a.879 827.828 aiw.aog 7w2.7w3 b54.azk 8o5.8il a7i.a1x 9r3.9wn aoi.aiy auv.apa 82w.7xc a87.a88 a2q.adp 9rk.9rl 7x7.7x8 8iz.8j0 9b3.9b1 9b5.9gp a34.a33 b5k.b5j a8i.bba 95d.8zv aul.ap2 9b8.8uk 8e1.8p5 ajb.b5h 9ba.9bb 82l.7wz adu.a8a ae8.b60 8p3.9ge 82u.9lw a31.9gt a8e.aug 87w.87x bb6.b5m 906.8um 82h.7wx b14.avk 9h7.9h8 b10.b11 a8u.a3b b6h.b6g a99.a3p 8uz.8v0 90t.96d 8pk.8pl 895.896 aew.aev 8v2.966 aen.app 7xm.88q 8uv.8uu 9c0.90x bc7.akh apx.apy av7.bbs 9hi.9bz aep.aeq 8pq.8pr 8ka.8pt 7y1.7y0 8e8.8js aqj.aw4 afa.avy a9x.a4d 8eu.8ke bcm.bch al1.afi 915.899 9yf.9yg 917.916 afc.afb 9ce.8vu b19.b1a 9na.af1 9tx.9tw 9ig.9ih ar6.ar7 9tl.9tm ag2.ag4 9il.9o6 8wq.97u a4s.a4t 7ze.8ll 8wa.8w6 8g3.8g4 7z8.7z7 9is.9d8 8wj.8lc a5d.a5e 9ds.988 ab5.ab6 9dm.982 aba.abb 8ao.8an 8wx.8wy 802.803 9uq.9uo ah0.aml 9or.9os 8bw.8hg 8h2.8bi 9eb.98q 9jx.9ed 9eg.9ef c7h.c1x e21.dwh eoc.eob e23.e7n etj.eti ccn.ci7 c70.c1h edq.edr ezu.edo eor.eoq cop.cu7 dai.dln edh.edi col.cu5 dlw.drg dam.d52 dar.das cjv.d0i dbc.dgw dgr.db7 cp7.c8f ck1.cpl eur.f0b epr.ek7 e30.e31 dy1.dmx c37.bxq ev4.f68 cpd.dbm bxc.brt c2z.bxf cp5.cjl euw.f0f epo.ek4 f6w.f6q bya.c3s dsm.dsn f1a.f6u bss.cf4 f1e.f1d e40.dyg epy.eke bsy.byi dn0.e9c ef3.ef2 e45.e46 dsp.evp dy4.f6k eq7.e9l e9a.dhx dyj.e43 cfu.clf dic.dct d1n.cqm e4t.e4s dd6.diq c9p.c45 di7.d1h f7u.f7v eg2.eg3 f7s.ewr ca8.cfs bz3.c4n el9.ela c4b.c9w ea6.f22 eqy.elh dny.dnx f7j.efj dtb.cfe e4z.dtv eb0.eb1 c5c.bzs cre.cas egg.e5b bzh.bzi dzv.du6 dzz.e5j bu5.bu6 em5.f2n cws.cwr cwp.cwo cx1.d2l btq.d26 du1.dzl exu.ext cxj.cs0 cbm.c62 c65.c64 cme.cgu ebj.ebi dv0.dv1 emt.ese emm.exp d8i.de3 de8.de7 d8z.dej cru.cma chh.chg ece.ecf esx.esw ehp.en9 f9r.f47 f9v.f4b f49.ei2 c18.c6s e6m.e6k g1x.g1w hlm.hln i21.i22 i84.i2k fwp.fr5 gdb.g7q iua.ioq goe.god g7j.g7i fqx.fld gtv.gtt fri.fly g8h.g8i ief.i8v fm6.fm5 j0f.ijs gjm.gp6 h0p.gjy hbr.hbq i9i.i3y h0k.h0j hhk.hc4 hsk.hsl hmt.hms gkh.gq1 j11.ivg hhq.h6p fmk.fxr fmo.fxv gej.g8z gpm.gv6 i9b.i3r fsx.fyh g9r.hia ifi.i9y h1u.hny gqj.gw3 ht3.hnj gfl.iqw gl1.hnm fyf.g3z gq7.gq8 hcc.hyk iqd.j1q iqu.ila gqq.j1z fyc.g3x iqp.gf2 hyv.j1x ia5.gkz iqn.iqo hnh.iqm ia7.ia6 h1a.h1b j1h.j1i j1m.iw2 fyt.ifa fyo.fyn ilx.j2k gld.glc i59.i58 h1x.h1y iay.i5c fo7.hj4 hzi.ilk glh.htp i4z.i4y gla.iae ftw.ftx igf.ige hu5.ili ig3.ig2 gwj.h22 i56.i5a j2q.hol hzu.hty gmb.gmc ibj.huu fum.fun ib7.ib8 gm5.grn im8.im7 imk.j32 igv.hun imb.ima imm.imn imz.ihf fpq.fpp hex.hki hpw.hkd ghb.gbq gse.gxy g68.g0n hvp.i6t iby.hpr gh5.gbk fv6.fv7 h3l.gy1 gsa.gs9 fpd.fpc gc8.gc9 hf9.hkq icq.i1o i1q.i1r gnm.gnn fvy.fqd gcp.gco g1d.fvt gnf.ghv hl7.hfn h48.h49 ii8.ii7 j4s.j4r gyj.gyg iz5.itl h9z.h4f mdx.m8d jxa.jxb mje.mp2 lxc.lxd mp7.mp8 kub.kuc mp4.mjk mou.mue lby.l6b jxt.jxu mph.mjy l0a.kp6 mk9.mka jgu.jgt mjv.mju kpa.kjq kp8.kjo lse.lh7 kjw.kjx k8y.kej lsg.lmw k8j.k8i jxr.k8w muz.m8q kf2.k9i jyj.jyk m9i.m9f kvq.l15 lyc.lyb lyp.lt5 ln8.lhp l6t.lyn jho.jhm l1f.l1g jnl.ji1 lsw.lc3 l13.kew li1.lch m45.mqc k48.k49 lc7.l6n lzi.lty klb.kfs kqq.k4l mfy.mfx l7e.l7f ltr.ltw l1p.ltj k4f.jid k4s.jz8 jnt.jtd jnp.ji8 kfm.ka2 lz7.m4r ml9.mfp jo3.jij maq.mam lnx.lnw k4n.k4o mr8.mg4 mqy.mqs lz5.m4p jo8.jo7 kwl.l24 l29.l2a juj.jui kg9.kwy k5j.kgn jit.jod klz.k59 lu5.lom kx3.l2n lup.m5v lzt.lua m5i.m5j jou.jj9 lui.loy l2z.l8j k5l.k5k mxc.mrp jj1.jj2 ldi.ldj kme.kxm ks4.kml le8.l8q kmv.khb jjn.kh3 mbx.mhi l3g.l3k m6a.m6b lvc.lep jv4.jv3 l3d.k0p ky2.ky3 l92.lkc lpm.lvg lee.ms9 mhf.ms7 jvw.k1g lw4.m1o kyq.kyp lqd.lqc mte.mtd kd3.kd2 kod.koc mzo.mzn jqr.jwb jlg.jlh l52.laj kda.jwm l4v.ktq jqo.jl2 lr2.lr3 lwu.m7y lwe.m1y kts.ko8 ktu.lg1 kzg.kzh lfy.lfx jwi.jld qeb.q8r qe6.qe7 opd.opf nm5.nrp qpf.qpg our.p0b pbc.p5s ojr.o8n op1.op0 pb7.pb6 qee.qed ph5.ph6 q8p.pxk qk2.qei oe2.o8i ovr.ovq qka.py2 pnh.phv pnc.phs pna.psu p6v.p6w pyn.pt3 pbz.pc0 pcd.p6t oft.ofs qa0.q4g p21.p20 pcj.pt7 pip.q4x p1f.p6z nde.ndj ox6.olz nzp.nzq ogc.ogd p29.p28 ntz.nof or6.or5 o53.o54 qre.qrd ofx.oad nd4.no8 p89.p8a q54.qao pph.ppg qhe.qbt pe7.p8n omg.omf oxh.orx qs4.qs3 ppe.pju nuu.npa ppm.ppl o60.o0g p8u.oxq npe.npd omo.oh4 o63.o62 p3f.p3e pvm.pvl o0y.o0x q6h.qhl qst.qc5 ohh.ohg o13.o12 q6r.q6s qn3.qn2 qbz.q6f nkb.neq p3w.p3v q1b.q1c o69.o0o oi9.ocp oyq.ohz qii.qcy pwy.pwx oty.ooe qow.qja qui.qoy o7t.o29 nr1.nfx nr5.ng1 ois.od8 pau.plz q82.q83 qdk.q80 plu.plv o24.o23 o2g.o80 otw.ozg nfz.odb oub.oua tbp.t0l rhc.rhb ry4.rhf r60.r62 rn1.r6d tbr.t67 rn6.rhn thx.t6t ukq.ukr tny.tie u9q.u4c rt5.rnl sfc.s46 uff.ufg rzl.rzk tzi.toe uly.ulx tj3.tdj t2g.t2f t7u.t7t sr1.sr2 uag.uah t1v.s4m uam.ulq tu7.tiz sl7.rib sra.slq riq.rd5 ugl.ugm rdj.r7z rjh.rjg r7w.rj2 sge.sly sb7.sb8 ss1.sxk tzy.u5j t8k.sxg rjm.re2 rzr.ru7 ree.r8u rva.s0u tkd.tpx shm.sc2 tk4.tk3 sbi.s5y tq1.tvl sn3.sn2 rk5.rk6 sbn.sbl tk6.tk7 ubu.uhe rk1.rk0 r8n.r8o s0j.ruz uhc.umu t9a.t98 tpv.tvf sms.sh8 s0x.s0y smn.smm uhy.tvq s1j.s1k tw3.tw4 rf7.rf8 sta.snq r9t.rl0 s71.s72 rqg.s77 tqd.tkt rq4.rkk tky.tkx rlc.rqx sip.sio udm.u82 r9z.ra1 rwk.rqz rwf.s20 u2b.twr u7r.udb uop.uj5 sp7.sp6 udw.u8c rrl.s2r rrg.rrf trz.txk sjb.sdr rgr.rgs sp3.sp4 rly.rlz t0d.t0e uow.uox upb.upc rm6.rgm tba.t05 se2.se4 ue8.ue7"/*end*/.split(" ").filter(Boolean).map(v=>v.split(".").map(n=>parseInt(n,36))));
const grounds=[];
// {rocks, sites: four lists where places may stand, solid: cells nobody lives on,
// left and came: cells whose place has moved aside from a road, and where it went}
export function groundOf(sector){
 if(grounds[sector])return grounds[sector];
 let seed=(20261227+sector*7919)%2147483647;const pick=n=>(seed=seed*48271%2147483647)%n;for(let i=0;i<9;i++)pick(9);
 const own=belt(sector),big=[...MIDDLE,...BOSS_SPOTS],taken=[],solid=new Set([...PALACE.cells,...BOSS_SPOTS.flatMap(bossCells)].filter(c=>sectorOf(c)===sector));
 const place=()=>{for(let i=0;i<20000;i++){const c=corner(sector)+(1+pick(SECTOR-2))*SIZE+1+pick(SECTOR-2);if(taken.every(t=>near(t,c)>1)&&big.every(t=>near(t,c)>2)){taken.push(c);solid.add(c);return c;}}throw Error("map_full");};
 const rocks=Array.from({length:HILLS[own]},(_,i)=>Object.freeze({cell:place(),kind:i%3===1?"lake":"mount"}));
 // Twice the places and one more: a wave never stands where the last one stood.
 const sites=Array.from({length:GROUPS},(_,g)=>Array.from({length:2*share(SLOTS[own].length,g)+1},place));
 // The yard came later. Only what stood in it or right at the fence moves to the
 // nearest free cell of the sector; everything else keeps its place.
 const move=c=>{
  if(!atYard(c,1))return c;
  let best=null,least=Infinity;for(let i=0;i<SECTOR*SECTOR;i++){const x=i%SECTOR,y=Math.floor(i/SECTOR),n=corner(sector)+y*SIZE+x;if(x<1||y<1||x>SECTOR-2||y>SECTOR-2||atYard(n,1))continue;
   const p=at(n),q=at(c),v=Math.hypot(p.x-q.x,p.y-q.y);if(v<least&&taken.every(t=>near(t,n)>1)&&big.every(t=>near(t,n)>2)){least=v;best=n;}}
  taken[taken.indexOf(c)]=best;solid.delete(c);solid.add(best);return best;
 };
 for(const [i,r] of rocks.entries())rocks[i]=Object.freeze({...r,cell:move(r.cell)});
 for(const l of sites)for(const [i,c] of l.entries())l[i]=move(c);
 // The cells left behind stay closed and the new ones are not in `solid`, so no lair changes its footprint.
 const left=new Set(),came=new Set();for(const l of sites)for(const [i,c] of l.entries())if(ASIDE.has(c)){left.add(c);came.add(l[i]=ASIDE.get(c));}
 if(own==="red")for(let y=0;y<YARD.size;y++)for(let x=0;x<YARD.size;x++){const c=(YARD.y+y)*SIZE+YARD.x+x;if(sectorOf(c)===sector)solid.add(c);}
 return grounds[sector]=Object.freeze({belt:own,rocks,sites,solid,left,came});
}
// Places come in waves: every place lives for WAVE and then stands somewhere
// else. A taken place is gone until the next wave of its group. The time alone
// decides where everything stands, so all players see the same without a table.
// An id is "s<sector>.<slot>.<wave>": changing anything here moves places under
// squads on the road.
export const WAVE=3*HOUR;
const EPOCH=Date.UTC(2026,11,28),LAST=999999;
const start=(group,n)=>EPOCH+group*WAVE/GROUPS+n*WAVE,current=(group,now)=>Math.max(0,Math.floor((now-start(group,0))/WAVE));
function standing(sector,slot,wave){
 const {belt:own,sites}=groundOf(sector),g=slot%GROUPS,m=share(SLOTS[own].length,g),list=sites[g],cell=list[(wave*m+((slot>>2)+wave)%m)%list.length],kind=SLOTS[own][slot];
 const level=own==="red"?4:own==="yellow"?3:ring(cell)<GREEN/2?(slot%3===2?2:1):slot%3===0?1:2;
 return {id:"s"+sector+"."+slot+"."+wave,cell,kind,level};
}
// How many places of a sector are open. The quiet edge grows with its own
// lairs, the middle with the whole district; both start with enough for a few.
export function openIn(sector,here,all){
 const own=belt(sector),most=SLOTS[own].length;
 return Math.min(most,own==="green"?8+here:own==="yellow"?10+Math.floor(all*20/CAPACITY):12+Math.floor(all*24/CAPACITY));
}
export const placesIn=(sector,now,open)=>Array.from({length:open},(_,slot)=>standing(sector,slot,current(slot%GROUPS,now)));
// crowd: the number of lairs in every sector.
export const crowdOf=homes=>{const l=Array(SECTORS).fill(0);for(const h of homes)l[sectorOf(h)]++;return l;};
export const placesAt=(now,crowd=Array(SECTORS).fill(0))=>{const all=crowd.reduce((a,n)=>a+n,0);return crowd.flatMap((here,s)=>placesIn(s,now,openIn(s,here,all)));};
const parse=id=>{const m=typeof id==="string"&&/^s(0|[1-9]\d?)\.(0|[1-9]\d?)\.(0|[1-9]\d{0,5})$/.exec(id);if(!m)return null;const [sector,slot,n]=m.slice(1).map(Number);return sector<SECTORS&&slot<SLOTS[belt(sector)].length&&n<=LAST?{sector,slot,n}:null;};
// A squad that was on the road while the map grew keeps its place as "x<kind>.<level>.<cell>".
const former=id=>{const m=typeof id==="string"&&/^x([0-4])\.([1-4])\.(0|[1-9]\d{0,4})$/.exec(id);return m&&isCell(Number(m[3]))?{id,cell:Number(m[3]),kind:Object.keys(KINDS)[m[1]],level:Number(m[2])}:null;};
export const formerId=({kind,level},cell)=>"x"+Object.keys(KINDS).indexOf(kind)+"."+level+"."+cell;
export const isPlace=id=>!!parse(id);
export const pointOf=id=>{const p=parse(id);return p?standing(p.sector,p.slot,p.n):former(id);};
export const isLive=(id,now,open=99)=>{const p=parse(id);return !!p&&p.slot<open&&current(p.slot%GROUPS,now)===p.n;};
// When a place of this wave gives way to the next one; 0 for a place of the first map.
export const goneAt=id=>{const p=parse(id);return p?start(p.slot%GROUPS,p.n+1):0;};
const openInZone=(cell,belt)=>isCell(cell)&&zone(cell)===belt&&belt!=="red"&&!groundOf(sectorOf(cell)).solid.has(cell);
export const isOpen=cell=>openInZone(cell,"green");
export const moveZone=(cell,holder)=>isCell(cell)&&(zone(cell)==="green"||holder===true&&zone(cell)==="yellow");
// A lair covers two by two cells: its own one and three more on the side with the most
// room, best with nothing right behind its towers. Only the own cell is ever kept.
export function blockOf(cell){
 // Keep the footprint stable even after a change of palace ownership.
 const belt=zone(cell),{x,y}=at(cell);let cells=null,least=Infinity;
 for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
  const X=x-i,Y=y-j,c=Y*SIZE+X;if(X<0||Y<0||X>SIZE-2||Y>SIZE-2)continue;
  const four=[c,c+1,c+SIZE,c+SIZE+1],shut=four.filter(n=>!openInZone(n,belt)).length,v=9*shut+[c-SIZE,c+1-SIZE].filter(n=>!openInZone(n,belt)).length;
  if(v<least){least=v;cells=four;}
 }
 // Keep every existing legal home stable. A formerly unusable anchor can
 // also represent a clan plot crossing a seasonal resource spawn.
 if(least>=9&&x<SIZE-1&&y<SIZE-1&&belt!=="red"){
  const plot=[cell,cell+1,cell+SIZE,cell+SIZE+1];
  if(plot.every(n=>zone(n)===belt&&(openInZone(n,belt)||(groundOf(sectorOf(n)).left.has(n)||groundOf(sectorOf(n)).sites.some(group=>group.includes(n))))))
   return {cells:plot,free:false,seasonal:true};
 }
 // A place that moved here sleeps under an allied lair, like any other; nobody else settles on it.
 if(least<9&&cells.some(n=>groundOf(sectorOf(n)).came.has(n)))return {cells,free:false,seasonal:true};
 return {cells,free:least<9};
}
// Newcomers settle on the quiet edge. Two lairs may touch, but never share a cell.
export const canLive=(cell,holder=false)=>moveZone(cell,holder)&&blockOf(cell).free;
export const tooClose=(cell,homes)=>{const close=homes.filter(h=>near(h,cell)<3);if(!close.length)return false;const own=blockOf(cell).cells;return close.some(h=>blockOf(h).cells.some(c=>own.includes(c)));};
// The home whose square covers this cell and touches nobody, the cell itself first.
export const fitHome=(cell,homes,holder=false,good=()=>true)=>[cell,cell-1,cell-SIZE,cell-SIZE-1,cell+1,cell+SIZE,cell+SIZE+1,cell+1-SIZE,cell-1+SIZE].find(c=>isCell(c)&&near(c,cell)<2&&canLive(c,holder)&&blockOf(c).cells.includes(cell)&&!tooClose(c,homes)&&good(c))??null;
// Positions are measured from the occupied square, not the saved cell inside it.
const cornerOfHome=h=>blockOf(h).cells[0];
export const homeGap=(a,b)=>near(cornerOfHome(a),cornerOfHome(b));
export function sideBySide(a,b){
 const p=at(cornerOfHome(a)),q=at(cornerOfHome(b));
 return p.x===q.x&&Math.abs(p.y-q.y)===2||p.y===q.y&&Math.abs(p.x-q.x)===2;
}
export function sideHomes(home,others,holder=false,blocked=new Set()){
 const {x,y}=at(cornerOfHome(home));
 return [[0,-2],[0,2],[-2,0],[2,0]].map(([dx,dy])=>{
  const X=x+dx,Y=y+dy;if(X<0||Y<0||X+1>=SIZE||Y+1>=SIZE)return null;
  const start=Y*SIZE+X;
  const cells=[start,start+1,start+SIZE,start+SIZE+1];
  if(cells.some(c=>blocked.has(c)))return null;
  const ordinary=cells.find(c=>canLive(c,holder)&&cornerOfHome(c)===start&&!tooClose(c,others));
  if(ordinary!==undefined)return ordinary;
  return moveZone(start,holder)&&blockOf(start).seasonal&&!tooClose(start,others)?start:null;
 });
}
// A full shared edge also permits diagonal neighbours in the next row.
export const staggered=(home,mates)=>mates.some(h=>homeGap(home,h)===2)&&!mates.some(h=>sideBySide(home,h));
export function alignedHome(home,mates,others,holder=false,blocked=new Set()){
 if(!staggered(home,mates))return home;
 const from=at(cornerOfHome(home)),distance=c=>{const p=at(cornerOfHome(c));return (p.x-from.x)**2+(p.y-from.y)**2;};
 const options=mates.filter(h=>homeGap(home,h)===2).flatMap(h=>sideHomes(h,others,holder,blocked));
 return options.filter(c=>c!==null&&zone(c)===zone(home)&&homeGap(home,c)<=2).sort((a,b)=>distance(a)-distance(b)||a-b)[0]??null;
}
// A newcomer goes to one of the emptiest sectors, so nobody is crowded into a
// corner. Inside it the lair stands where it leaves the most room for the next.
// shun: is this bad ground, 0 to 1? It is taken only when nothing else is left.
export function pickHome(homes,random,shun=()=>0){
 if(homes.length>=CAPACITY)return null;
 const crowd=crowdOf(homes),roll=n=>Math.min(n-1,Math.floor(random()*n)),order=crowd.map((n,s)=>({n,s,r:random()})).filter(o=>belt(o.s)==="green").sort((a,b)=>a.n-b.n||a.r-b.r);
 for(const tight of [false,true])for(const {n,s} of order){
  const from=at(corner(s)),around=homes.filter(h=>{const p=at(h);return p.x>=from.x-8&&p.x<from.x+SECTOR+8&&p.y>=from.y-8&&p.y<from.y+SECTOR+8;}),open=[];
  for(let y=0;y<SECTOR;y++)for(let x=0;x<SECTOR;x++){const c=corner(s)+y*SIZE+x;if(ring(c)>0&&canLive(c)&&!(tight?tooClose(c,around):around.some(h=>near(h,c)<GAP)))open.push(c);}
  if(!open.length)continue;
  const free=new Set(open),{rocks,sites}=groundOf(s),stands=sites.flat();
  const cost=c=>30*rocks.filter(r=>near(r.cell,c)<2).length+4*stands.filter(t=>near(t,c)<2).length+(n?open.filter(o=>near(o,c)<GAP).length:0)+1000*shun(c);
  let best=null,least=Infinity;for(let i=0;i<Math.min(48,free.size*2);i++){const c=open[roll(open.length)],v=cost(c);if(v<least){least=v;best=c;}}
  return best;
 }
 return null;
}
export function walk(a,b){const p=at(a),q=at(b);return Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)*CELL_MS/1000)*1000;}
// The weaker side counts twice, so a mixed squad beats a one-sided one.
export function odds(power,need){
 const a=Math.min(1.5,power.attack/need),d=Math.min(1.5,power.defense/need);
 return Math.max(5,Math.min(95,Math.round((Math.min(a,d)*2+Math.max(a,d))/3*80)));
}
// The same sums as the server keeps for raids, for the warriors on the page.
export function squadOf(units,bonus){
 const sum=key=>units.reduce((n,u)=>n+u.n*u[key],0);
 return {attack:Math.floor(sum("attack")*(100+bonus.attack)/100),defense:Math.floor(sum("defense")*(100+bonus.defense)/100),carry:Math.floor(sum("carry")*(100+(bonus.carry??0))/100)};
}
// What is left of the daily limit of the map; raids have none of it.
export function leftToday(day,now){
 const same=day&&day.d===Math.floor(now/DAY);
 return Object.fromEntries(Object.keys(DAILY).map(k=>[k,Math.max(0,DAILY[k]-(same?day[k]??0:0))]));
}
// When the daily limit begins anew.
export const nextDay=now=>(Math.floor(now/DAY)+1)*DAY;
// What one warrior brings from a mine: 3 gold at level 1, 4 at level 2, 5 at level 3.
export const headGold=point=>Math.round((KINDS[point.kind].head??0)*RICH[point.level]);
// bonus: per cent more on the land of a stronghold of the own clan, within the same daily limit.
export function marchOffer(point,home,power,left,count,now,bonus=0){
 const k=KINDS[point.kind],rich=RICH[point.level]*(100+bonus)/100,find=([base,share],max)=>Math.min(max,Math.floor((base+power.carry*share)*rich));
 const room={ore:left.ore??left.items,items:left.items},materials={};
 for(const [id,n] of Object.entries(k.materials)){const own=id==="ore"?id:"items",got=Math.min(room[own],Math.floor(power.carry*rich/n));if(got){materials[id]=got;room[own]-=got;}}
 return {walk:moonRoad(walk(home,point.cell),now),work:k.work,energy:k.energy??0,chance:k.fight?odds(power,NEED[point.level]):100,
  loot:{gold:k.head?Math.min(left.gold,Math.floor(count*headGold(point)*(100+bonus)/100)):find(k.gold,left.gold),wood:find(k.wood,left.wood),materials}};
}
// Raids on neighbours. Only grown lairs take part, nobody may be hit twice in
// a row, and the storehouse keeps most of the wood. Gold and items of the
// neighbour are never touched: the gold prize comes from the game itself.
export const STRIKE=Object.freeze({den:3,gap:2,energy:20,shield:8*HOUR,first:48*HOUR,fire:HOUR,muster:10*minute,fight:minute,spy:50});
// A raid first gathers at the border, so even a close neighbour is warned in time.
export const strikeWalk=(a,b)=>STRIKE.muster+walk(a,b);
export function strikeBlock(own,target,now){
 return own<STRIKE.den?"own":target.level<STRIKE.den?"young":own-target.level>STRIKE.gap?"weak":target.shield>now?"shield":target.busy?"busy":null;
}
// Walls strengthen the warriors at home, and even an empty lair has a watch.
export const homeDefense=(level,sum)=>Math.floor(sum*(100+10*level)/100)+15*level;
// Squads of clanmates in a lair: they count for no more than the lair itself, so help doubles a defense at most.
export const GUARD=Object.freeze({most:3});
export const helpedDefense=(own,help)=>own+Math.min(own,help);
// No luck between wolves: whoever attacks a lair or the palace wins only when stronger. Equal strength holds the walls.
export const stronger=(attack,defense)=>attack>defense;
// Wolf raiders are archers against the fangs: their own share of the strength of a squad counts COUNTER.more per cent
// more, only as far as the other side consists of fangs, and once. units: [{id,n,attack,defense}], power: the strength
// of the whole squad with the hero in it; share: whole per cent of fangs among those they meet; opens: the barracks they need.
export const COUNTER=Object.freeze({by:"raider",foe:"fang",more:30,opens:3});
export const counterFull=(units,key,power)=>{
 const sum=list=>list.reduce((n,u)=>n+u.n*u[key],0),own=sum(units.filter(u=>u.id===COUNTER.by));
 return own?Math.floor(Math.floor(power*own/sum(units))*COUNTER.more/100):0;
};
export const counterAt=(full,share)=>Math.floor(full*share/100);
export const shareOf=(n,all)=>all>0?Math.floor(n*100/all+1e-9):0;
// Share of an attacking squad that is wounded, and share of those wounded that die.
// Only an attack the player has started kills: never a defence, a hunt or a raid in the woods.
export const HURT=Object.freeze({won:.15,lost:.4}),DEATH=Object.freeze({won:.25,lost:.5});
export const strikeHurt=(n,won,traps=0)=>traps+Math.max(won?0:1,Math.floor((n-traps)*(won?HURT.won:HURT.lost)));
export const fallen=(hurt,won)=>Math.floor(hurt*(won?DEATH.won:DEATH.lost));
export const strikeGold=(level,left)=>Math.min(left,15*level);
// A quarter of the storehouse is always safe, and a raid takes three tenths of the rest.
export const exposedWood=(wood,cap)=>Math.floor(Math.max(0,wood-Math.floor(cap/4))*.3);
export const strikeLoad=carry=>carry*4;
// What the scouts saw: warriors at home, defense and wood within reach; fangs: their share of the defenders in per cent,
// more: what raiders among the defenders would add against nothing but fangs.
export const isSpy=s=>s!==null&&typeof s==="object"&&isCell(s.home)&&Array.isArray(s.units)&&[3,4].includes(s.units.length)&&[s.at,s.level,s.defense,s.wood,s.wall??0,s.traps??0,s.help??0,s.fangs??0,s.more??0,...s.units].every(n=>Number.isSafeInteger(n)&&n>=0);
// The world boss: one shared health for everybody, on a timetable of its own.
// It wakes every second day at 06:00 UTC, stays for 36 hours and rests a night.
// Health falls through five stages, so few hunters earn a part and many earn all.
export const BOSS=Object.freeze({epoch:Date.UTC(2026,11,1,6),period:48*HOUR,awake:36*HOUR,fight:10*minute,energy:20,tries:5,
 stages:Object.freeze([1000,3000,7000,15000,30000]),gold:Object.freeze([0,50,100,150,250,400]),essence:Object.freeze([0,1,2,3,4,6])});
export const BOSS_HEALTH=BOSS.stages.at(-1);
export const bossRound=now=>{const n=Math.floor((now-BOSS.epoch)/BOSS.period),from=BOSS.epoch+n*BOSS.period;return {n,from,until:from+BOSS.awake,next:from+BOSS.period};};
export const bossStage=damage=>BOSS.stages.filter(s=>damage>=s).length;
export const bossDamage=power=>power.attack+Math.floor(power.defense/2);
// Guards take the blows: the more defense in a squad, the fewer wounded.
export const bossWounds=(power,count)=>Math.max(1,Math.floor(count*.4*power.attack/Math.max(1,power.attack+power.defense)));
// A share for the common success and a share for the own damage.
export const bossReward=(stage,own)=>({gold:BOSS.gold[stage]+Math.min(200,Math.floor(own/10)),wood:0,
 materials:Object.fromEntries(Object.entries({fang:Math.min(10,Math.floor(own/250)),ore:Math.min(10,Math.floor(own/250)),essence:BOSS.essence[stage]}).filter(([,n])=>n))});
export const isBoss=b=>{
 const ok=n=>Number.isSafeInteger(n)&&n>=0;
 return b!==null&&typeof b==="object"&&[b.n,b.from,b.until,b.next,b.damage,b.stage,b.hunters,b.tries,b.mine].every(ok)&&b.stage<=5&&typeof b.dead==="boolean"&&
  Array.isArray(b.top)&&b.top.every(t=>typeof t?.name==="string"&&ok(t.dmg))&&(b.reward===null||[b.reward?.n,b.reward?.stage,b.reward?.own].every(ok)&&b.reward.stage<=5);
};

// "NPC " is reserved by the server. Keep raw names for identity, alarms and battle matching.
export const worldWolf=name=>typeof name==="string"&&name.startsWith("NPC ");
export const wolfName=name=>worldWolf(name)?name.slice(4):name;
const worldLabels={ru:"Персонаж мира",uk:"Персонаж світу",en:"World character",fr:"Personnage du monde",ar:"شخصية من عالم اللعبة",zh:"世界角色"};
export const worldLabel=language=>worldLabels[language]??worldLabels.ru;
