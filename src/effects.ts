import type { Attack, Effect } from './moves.ts'

// A strike uses a local coordinate system facing right. One fighter is 80 units tall.
export const contact = 0.53
export const strikeDuration = (hits: number) => hits > 1 ? 540 : 900
const tau = Math.PI * 2
const { sin, cos, PI } = Math
const ink = '#252140'
const white = '#fffde3'
const gold = '#ffdb35'
const aqua = '#70efff'
const leaf = '#a4f038'
const pink = '#ff75bf'
const orange = '#ff762c'
const lilac = '#ce91ff'
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const out = (x: number) => 1 - (1 - clamp(x)) ** 3
const tint: Record<Effect, string> = {
  bolt: gold, gust: aqua, wing: white, vine: leaf, water: aqua, bubbles: aqua, ice: '#b3fbff',
  leaf, drain: leaf, psy: pink, flame: orange, dragon: '#9384ff', beam: gold, stars: gold, triad: pink,
  sludge: lilac, shadow: '#9e71ff', sting: lilac, rock: '#e59752', quake: '#e59752', bone: white,
  punch: orange, kick: orange, pierce: gold, bite: white, clamp: '#ff6850', slash: white,
  dash: gold, slam: orange, lick: pink, coins: gold, eggs: white,
}

export function paintStrike(ctx: CanvasRenderingContext2D, attack: Attack, t: number, distance: number) {
  const {name, effect} = attack
  const color = name === 'Danse Fleurs' ? pink : name === 'Poing Glace' ? aqua :
    name === 'Poing Éclair' ? gold : name === 'Lance-Soleil' ? leaf : tint[effect]
  const travel = clamp((t - .12) / (contact - .12))
  const hit = clamp((t - contact) / (1 - contact))
  const fade = 1 - clamp((t - .62) / .31)
  const end = distance - 7
  const front = 18 + (end - 18) * travel
  const tail = 18 + (end - 18) * clamp((t - .56) / .27)
  const power = clamp(t / .15) * fade
  const reach = travel ** 2 * (1 - out(hit * 1.25))
  let dx = 7 * reach - 4 * sin(PI * clamp(t / .23))
  let dy = -3 * sin(PI * travel)

  function path(points: number[], width: number, stroke: string, fill?: string) {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i+1])
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
  function line(points: number[], width: number, hue: string, edge = ink) {
    path(points, width + 2.4, edge)
    path(points, width, hue)
  }
  function oval(x: number, y: number, rx: number, ry: number, hue: string, edge = ink, angle = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), angle, 0, tau)
    ctx.fillStyle = hue
    ctx.fill()
    ctx.lineWidth = 1.3
    ctx.strokeStyle = edge
    ctx.stroke()
  }
  function glint(x: number, y: number, r: number, hue: string) {
    const s = r * .27
    path([x,y-r,x+s,y-s,x+r,y,x+s,y+s,x,y+r,x-s,y+s,x-r,y,x-s,y-s], .75, ink, hue)
  }
  function ring(x: number, y: number, r: number, hue: string, ratio = 1, angle = 0, sweep = tau) {
    ctx.beginPath()
    ctx.ellipse(x, y, Math.abs(r), Math.abs(r*ratio), 0, angle, angle + sweep)
    ctx.lineWidth = 4
    ctx.strokeStyle = hue
    ctx.stroke()
    ctx.lineWidth = 1.6
    ctx.strokeStyle = white
    ctx.stroke()
  }
  function shard(x: number, y: number, angle: number, r: number, hue: string) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    path([-r,0, -r*.28,-r*.36, r,0, -r*.28,r*.36], 1, ink, hue)
    path([-r*.45,0,r*.5,0], 1.2, white)
    ctx.restore()
  }

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha = power
  if (attack.copy && t < .3) {
    for (let i=0; i<10; i++) {
      const a = i*tau/10
      const r = out(t/.3)*42
      oval(cos(a)*r, sin(a)*r, 12-t*38, 12-t*38, i%2 ? lilac : white, '#8941ae')
    }
  }

  switch (effect) {
    case 'bolt': {
      // Keep the main fork stable while the secondary branches curl around it.
      const big = name !== 'Éclair'
      if (tail < 26) {
        for (const sign of [-1,1]) {
          const x = dx + 8 + sign*13
          const y = dy - 2
          line([x,y,x+sign*5,y+5,x+sign*8,y+2,x+sign*12,y+7],1.6,gold,'#a95907')
          glint(x,y,4+1.4*cos(t*26),white)
        }
      }
      const zig = [tail, 0]
      for (let i=1; i<12; i++) {
        const x = 18 + (end-18) * i/12
        if (x <= tail || x >= front) continue
        const y = (i%2 ? 1 : -1) * (5 + 6*sin(i*7+t*16)) + 6*cos(i*2)
        zig.push(x - (i%2 ? 4 : 0),y)
        if (i%3 === 1) {
          const s = i%2 ? -1 : 1
          line([x,y,x+8,y+12*s,x+18,y+9*s,x+24,y+22*s],2,gold,'#a95907')
        }
      }
      zig.push(front,0)
      line(zig,big ? 10 : 7, gold, '#894031')
      path(zig,big ? 5 : 3,white)
      if (big && travel > .7) {
        const x = end - 18*(1-travel)
        const sky = [x-7,-69,x+8,-41,x-3,-43,x+8,-23,x-3,-25,x,0]
        line(sky,10,gold,'#894031')
        path(sky,4,white)
      }
      glint(front,0,11+4*sin(27*t),white)
      for (let i=0; i<6; i++) {
        const a = i*tau/6 + t*4
        const r = 17 + 7*cos(i*4+t*19)
        shard(front+r*cos(a),r*sin(a),a,6,gold)
      }
      break
    }
    case 'gust': {
      const x = front + hit*12
      const size = .35 + .65*out(travel)
      ctx.save()
      ctx.translate(x,5)
      ctx.scale(size,size)
      for (let j=0; j<8; j++) {
        const r = 6 + j*3.5
        const y = 28 - j*8
        const cx = sin(t*15-j*.55)*5
        oval(cx,y,r,6+j*.4,'#7cdaefa6','#3581b7')
        ring(cx,y,r,'#3aabd1',.33,t*18+j*2.7,4.7)
      }
      for (let i=0; i<15; i++) {
        const a = i*2.4 + t*14
        const y = 37 - ((i*21+t*110)%82)
        const r = 28 - y*.45
        shard(cos(a)*r,y+sin(a)*6,a*.8,4+(i%3),i%3 ? leaf : white)
      }
      ctx.restore()
      break
    }
    case 'flame':
    case 'dragon': {
      const hot = effect === 'flame'
      const wide = name === 'Lance-Flammes'
      const length = Math.min(front-tail,wide ? distance : 60)
      const curve = (k: number) => sin(k*11)*cos(t*18)*5 - k*k*7 +
        (name === 'Danse Flammes' ? 13*sin(t*24-k*7) : 0)
      for (let layer=0; layer<3; layer++) {
        const flame = [front+13-layer*3,0]
        for (const sign of [1,-1]) {
          for (let j=0; j<=20; j++) {
            const k = (sign===1 ? j : 20-j)/20
            const r = ((wide ? 16 : 12)-layer*4 + 3*sin(k*27-t*31))*(1-k)
            const tip = j%4===2 ? 10*(1-k) : 0
            flame.push(front-length*k-tip,curve(k)+sign*r)
          }
        }
        const hues = hot ? ['#ff5526',gold,white] : ['#7653ed',aqua,white]
        path(flame,1.3,layer ? hues[layer] : hot ? '#a92c20' : '#502b92',hues[layer])
      }
      for(let j=0;j<10;j++) {
        const k=(t*2+j*.21)%1
        const x=front-length*k
        const y=curve(k)+(j%2 ? -1 : 1)*(14+7*cos(j+t*16))
        shard(x,y,-.4,4,hot ? gold : aqua)
      }
      break
    }
    case 'water':
    case 'beam':
    case 'ice': {
      const frost = effect === 'ice'
      const water = effect === 'water'
      const edge = water ? '#1760c7' : frost ? '#4769ce' : name === 'Lance-Soleil' ? '#469f37' : '#cf5331'
      const w = name === 'Hydrocanon' || effect === 'beam' ? 17 : 9
      const jet = []
      for (let j=0; j<=24; j++) {
        const x = tail+(front-tail)*j/24
        jet.push(x, water ? sin(x*.14-t*25)*2.5 - (name === 'Cascade' ? 20*sin(PI*j/24) : 0) : 0)
      }
      line(jet,w,color,edge)
      path(jet,w*.42,white)
      for (let i=0; i<11; i++) {
        const x = tail+(front-tail)*((i/11+t*2)%1)
        const y = (i%2 ? 1 : -1)*(w*.7+7*sin(i*5+t*12))
        if (water) oval(x,y,3.8,2.4,aqua,edge)
        else if (frost) shard(x,y*1.5,i+t*9,8,aqua)
        else ring(x,0,w,color,.72,0,tau)
      }
      glint(front,0,w*1.35,white)
      if (frost && hit>0) for(let j=0;j<7;j++) {
        const a = j*tau/7
        shard(end+cos(a)*21,sin(a)*21,a,17,white)
      }
      break
    }
    case 'vine':
    case 'lick': {
      const tongue = effect === 'lick'
      const hue = tongue ? pink : name === 'Fouet Lianes' ? leaf : '#ff996a'
      for (const sign of tongue ? [1] : [-1,1]) {
        const points = []
        for (let j=0;j<=32;j++) {
          const k = j/32
          points.push(17 + (front-17)*k*(1-out(hit*.95)),sign*18*sin(PI*k)*sin(t*12+k*5))
        }
        line(points,tongue ? 12 : 5,hue)
        path(points,1.3,white)
      }
      break
    }
    case 'psy':
    case 'shadow':
    case 'drain':
    case 'triad': {
      const dark = effect === 'shadow'
      if (dark) oval(front,0,16,16,'#48216d',lilac)
      for(let j=0;j<5;j++) {
        const x = front - Math.min(front-tail,j*12)
        const r = 9+6*cos(t*12-j)+j*2
        ring(x,0,r,color,1.45,t*6+j,5.6)
      }
      for(let i=0;i<9;i++) {
        const a = i*tau/9+t*9
        if (effect === 'drain') {
          const x = end - (end-17)*clamp((t-.39-i*.026)*2.6)
          oval(x,16*sin(a),4,4,leaf,'#20663e')
        } else if (effect === 'triad') {
          const c = [aqua,orange,gold][i%3]
          oval(front+cos(a)*17,sin(a)*17,6,6,c)
        } else glint(front+22*cos(a),24*sin(a),5,i%2 ? white : color)
      }
      break
    }
    case 'quake':
    case 'rock': {
      if (effect === 'quake') {
        const crack = []
        for(let i=0; i<17; i++) crack.push(8+(front-8)*i/16,32+(i%2 ? 4 : -3))
        line(crack,4,orange)
        if (name === 'Tunnel') dy = 28*sin(travel*PI)
      }
      for (let i=0; i<6; i++) {
        const u = clamp(travel*1.4-i*.08)
        const x = 13+(end-13)*u
        const y = effect==='rock' ? (i-3)*4-22*sin(PI*u) : 29-34*sin(PI*u)
        const r = 4+i%3*2
        path([x-r,y,x-3,y-r,x+r,y-r*.6,x+r,y+4,x,y+r,x-r,y+2],1.6,ink,i%2 ? '#91523a' : '#e5a060')
        path([x-r*.6,y,x-2,y-r*.55,x+r*.6,y-r*.35],1.6,'#ffdea0')
      }
      break
    }
    case 'leaf':
    case 'coins':
    case 'eggs':
    case 'stars':
    case 'bubbles':
    case 'sludge':
    case 'sting':
    case 'bone': {
      const count = effect==='bone' ? 1 : name==='Double Dard' ? 2 : name==='Dard-Venin' ? 1 : 7
      for (let i=0; i<count; i++) {
        const u = clamp(travel*1.27-i*.045)
        const x = 16+(end-16)*u
        const y = (i-(count-1)/2)*(6+3*sin(PI*u))-sin(u*PI)*11
        const r = 6+i%3
        switch (effect) {
          case 'leaf':
            oval(x,y,11,4.7,color,'#165432',t*12+i)
            path([x-9*cos(t*12+i),y-9*sin(t*12+i),x+8*cos(t*12+i),y+8*sin(t*12+i)],1.5,white)
            break
          case 'coins':
            oval(x,y,2+5*Math.abs(cos(t*17+i)),8,gold,'#a44f18')
            path([x,y-4,x,y+4],2,white)
            break
          case 'stars':
            path([x-14,y+3,x,y],3,gold)
            glint(x,y,r+3,white)
            break
          case 'sting':
            path([x-14,y,x,y],2,white)
            shard(x,y,0,count===1 ? 17 : 10,color)
            break
          case 'bone':
            ctx.save()
            ctx.translate(name==='Osmerang' ? x-(x-16)*out(hit) : x,y)
            ctx.rotate(t*17)
            line([-15,0,15,0],6,white)
            for(const side of [-15,15]) for(const top of [-3,3]) oval(side,top,4,4,white)
            ctx.restore()
            break
          default:
            oval(x,y,r,r+(effect==='eggs' ? 4 : 0),effect==='bubbles' ? '#54d8fa99' : color, effect==='bubbles' ? '#1879c9' : ink)
            oval(x-2,y-2,2,2,white,white)
        }
      }
      break
    }
    case 'bite':
    case 'clamp': {
      dx = (distance-50)*reach
      const gap = 4+27*(1-travel)
      for (const sign of [-1,1]) {
        const y=sign*gap
        if (effect === 'bite') {
          for (let j=-2;j<=2;j++) {
            const x = end+j*10
            path([x-5,y+sign*7,x,y-sign*7,x+5,y+sign*7],1.6,ink,white)
          }
        } else {
          line([front-24,0,front-13,y+sign*9, front+12,y+sign*5, front+20,y],8,color)
        }
      }
      break
    }
    case 'slash':
    case 'wing':
    case 'kick':
    case 'punch':
    case 'dash':
    case 'slam':
    case 'pierce': {
      dx = (distance-42)*reach
      dy = -(effect === 'slam' ? 37 : effect === 'kick' ? 21 : 8)*sin(PI*travel)
      for(let j=0; j<7; j++) {
        const x = dx - 10 - (j%3)*8
        const y = dy + (j-3)*6
        const length = (name==='Vive-Attaque' ? 48 : 25)*reach
        if (length>1) line([x-length,y+2,x,y],1.8,white,'#488ac4')
      }
      if (travel<.55) break
      const x = dx+28
      if (effect==='slash' || effect==='wing') {
        for(let i=-1;i<=1;i++) {
          const s = i*10
          path([x+s+16,-25,x+s+4,0,x+s-18,22,x+s-4,-3],1.5,ink,i ? white : aqua)
        }
      } else if (effect==='pierce') {
        shard(x,dy,0,17,white)
        ring(x,dy,8,gold,1.5,t*12,4.5)
      } else if (effect==='punch') {
        oval(x,dy,12,10,color)
        for(let i=-1;i<3;i++) oval(x+7,dy+i*5-3,5,3.8,color)
        oval(x+1,dy+6,7,4,color)
      } else if (effect==='kick') {
        line([x-13,dy-9,x,dy+4,x+11,dy],10,orange)
        path([x-2,dy+9,x+13,dy+4],3,white)
      }
      break
    }
    default: {
      const unhandled: never = effect
      return unhandled
    }
  }

  // Localised sparks at contact. Keep the health panels clear of any flash.
  if (hit>0) {
    ctx.globalAlpha = 1-hit
    ring(end,0,4+out(hit)*33,color)
    for (let i=0;i<13;i++) {
      const a = i*tau/13
      const r = 10 + out(hit)*(24+6*(i%4))
      const x = end+r*cos(a)
      const y = r*sin(a)*.78 + 12*hit*hit
      if (i%2) glint(x,y,6*(1-hit),color)
      else shard(x,y,a,10*(1-hit),white)
    }
  }
  ctx.globalAlpha = 1
  const recoil = sin(PI*clamp(hit*1.35))*(1-hit)
  return { dx, dy, recoil }
}
