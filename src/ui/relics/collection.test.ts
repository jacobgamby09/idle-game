import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { equipKeystone, keepRoll, setAtlas, setCards, setRuns } from '../../core/index';
import { relicDemo } from '../../../art/stjerneatlas/relics';
import { collection, collectionView, filtered, focusFind, lastDrops, setProgress, transfer, wearer } from './collection';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Samlingen i Reliquary og Codex', () => {
  it('åbner direkte fund på den rigtige fane og bevarer den anden fanes filter', () => {
    const view = collectionView();
    view.filters.relics = view.filters.keystones = 'missing';
    focusFind(view,'echo');
    expect(view).toEqual({tab:'keystones',filters:{relics:'missing',keystones:'all'},detail:'echo'});
    view.filters.keystones = 'found';
    focusFind(view,'bone');
    expect(view).toEqual({tab:'relics',filters:{relics:'all',keystones:'found'},detail:'bone'});
    focusFind(view,null);
    expect(view).toMatchObject({tab:'keystones',filters:{keystones:'all'},detail:null});
    expect(collectionView()).toEqual({tab:'relics',filters:{relics:'all',keystones:'all'},detail:null});
  });

  it('skjuler både antal og identitet for fund i låste dungeons', () => {
    const { relics, stones } = collection(relicDemo('start'));
    expect(relics.map(r => [r.id, r.owned])).toEqual([['charm',false]]);
    expect(stones).toEqual([]);
    expect(lastDrops(relicDemo('start'),relics)).toEqual([]);
  });

  it('skelner mellem manglende fund, aktive bonusser og et komplet sæt', () => {
    const s = relicDemo(), { relics, stones } = collection(s);
    expect(filtered(relics,'found').map(r => r.id)).toEqual(['charm','bone','signet','fang']);
    expect(filtered(relics,'missing').map(r => r.id)).toEqual(['dew','cloak','keyring']);
    expect(filtered(stones,'missing').map(r => r.id)).toEqual(['thorns']);
    expect(setProgress(s,'crypt').left).toBe(0);
    expect(setProgress(s,'grove').left).toBe(1);
    expect(setProgress(s,'vault').left).toBe(3);
    expect(lastDrops(s,[...relics,...stones]).map(i => i.id)).toEqual(['dew']);
    const full = collection(relicDemo('late'));
    expect(filtered([...full.relics,...full.stones],'missing')).toEqual([]);
  });

  it('holder roll, interval og chance adskilt og følger det bedste fund', () => {
    const s = relicDemo();
    const bone = () => collection(s).relics.find(i => i.id === 'bone')!;
    expect(bone()).toMatchObject({chance: .18, line:{val:'+8%',range:'3–10%'}});
    keepRoll(s,'bone',.1,true);
    expect(bone().line.val).toBe('+8%');
    keepRoll(s,'bone',1,true);
    expect(bone().line.val).toBe('+10%');
  });

  it('forudsiger begge heltes nye sten ved bytte, fjernelse, flytning og udskiftning', () => {
    const s = relicDemo('late'), aric = s.heroes[0]!, bryn = s.heroes[1]!;
    for (const [id,h,action] of [
      ['echo',bryn,'Swap'], ['echo',bryn,'Remove'], ['momentum',bryn,'Move'],
      ['thorns',bryn,'Replace'], ['echo',aric,'Equip'],
    ] as const) {
      const plan = transfer(s,id,h);
      expect(plan.blocked).toBeUndefined();
      expect(plan.action).toBe(action);
      expect(equipKeystone(s,h,plan.next)).toBe(true);
      for (const change of plan.changes) expect(change.hero.keystone).toBe(change.after);
    }
    expect(wearer(s,'momentum')).toBeUndefined();
  });

  it('beskytter en travl helt som både afsender og modtager', () => {
    const s = relicDemo('middle',true), aric = s.heroes[0]!, bryn = s.heroes[1]!;
    expect(transfer(s,'momentum',aric).blocked).toBe(bryn);
    expect(transfer(s,'echo',bryn).blocked).toBe(bryn);
    expect(equipKeystone(s,aric,'momentum')).toBe(false);
    expect(wearer(s,'momentum')).toBe(bryn);
  });
});
