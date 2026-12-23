import { it } from 'vitest';
import { routes, noteChange, sharedChords, nearKeys, calledKey } from '../src/view/changeKey';
import { tonicName } from '../src/view/homeMap';
it('x', () => { for (const f of [['C',''],['A','m']] as const) for (let r=0;r<12;r++) for (const k of ['','m'] as const) { const from={tonic:f[0],kind:f[1]}, to={tonic:tonicName(r,k),kind:k}; if (from.tonic===to.tonic&&from.kind===k) continue;
 for (const lv of ['intermediate','beginner'] as const) console.log(lv[0], calledKey(from),'→',calledKey(to), routes(from,to,lv).map(x=>x.chords.map(c=>c.name).join(' ')+' ['+x.nums.join(' ')+'] '+(lv==='intermediate'?x.name+' | '+x.about:'')).join('\n      ')); console.log('   ', JSON.stringify(noteChange(from,to)), sharedChords(from,to).map(s=>s.chord.name+':'+s.from+'/'+s.to).join(' ')); } console.log(nearKeys({tonic:'A',kind:'m'}),nearKeys({tonic:'B',kind:''})); });
