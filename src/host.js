/* HOST: the only place that knows where the game is running. The same files run everywhere, and this works out the rest.
   A phone app sets window.SQ_APP=1 before the game loads and may supply:
     SQ_ADS   = {childSafe, show() -> promise, reward() -> promise of true when watched to the end}
     SQ_STORE = see shop() in game.js
   Any place it does not recognise gets the safe choice: Grown-up only and no ads. */
const HOST=(()=>{const W=window,h=location.hostname,local=/^(localhost|127\.0\.0\.1)$/.test(h),ask=local&&!W.SQ_APP&&new URLSearchParams(location.search).get('site');
 const name=ask||(W.SQ_APP||/^(file|capacitor|ionic):$/.test(location.protocol)?'app':W.Wavedash?'wavedash':/(^|\.)crazygames\.[a-z.]+$/.test(h)?'crazygames':/(^|\.)itch\.(zone|io)$|(^|\.)hwcdn\.net$/.test(h)?'itch':local||W.claude||/(^|\.)github\.io$/.test(h)?'web':'other');
 const own=name==='web'||name==='app',set=(W.SQ_SETTINGS||{}).ads||{};let sdk=null,ads=W.SQ_ADS||null,me=null;
 if(name==='crazygames'){const req=(t)=>new Promise((yes,no)=>{if(!sdk)return no();const up=on=>me.onAd&&me.onAd(on);sdk.ad.requestAd(t,{adStarted:()=>up(true),adFinished:()=>{up(false);yes(true)},adError:e=>{up(false);no(e)}})});
  ads={show:()=>req('midgame'),reward:()=>req('rewarded')};const e=document.createElement('script');e.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';e.onload=async()=>{try{const k=W.CrazyGames.SDK;await k.init();if(k.environment==='crazygames'||k.environment==='local')sdk=k}catch(x){}};document.head.append(e)}
 /* slow = this place says when an ad really starts, so the game need not wait for one that never comes */
 return me={name,own,kid:own,full:own,ads,slow:name==='crazygames',onAd:null,level:set[name]||'off',
  ready(){try{if(W.Wavedash)W.Wavedash.init({debug:false})}catch(e){}},
  play(on){try{if(sdk)on?sdk.game.gameplayStart():sdk.game.gameplayStop()}catch(e){}},
  muted(){try{return!!(sdk&&sdk.game.settings&&sdk.game.settings.muteAudio)}catch(e){return false}}}})();
