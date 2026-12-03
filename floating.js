(() => {
  'use strict';
  if (globalThis.__chatContinueFloating) return;
  globalThis.__chatContinueFloating = true;
  const api = globalThis.ChatContinueUIBridge, C = globalThis.ChatContinueCore;
  const host = document.createElement('div');
  host.id = 'chat-continue-floating';
  host.style.cssText = 'position:fixed;right:24px;bottom:145px;z-index:2147483646';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{font:14px/1.5 system-ui,sans-serif;color:#eaf1ff;color-scheme:dark}
    *{box-sizing:border-box}button,input,textarea{font:inherit}button{cursor:pointer;border:1px solid #42516b;border-radius:10px;background:#23314b;color:#fff;padding:8px 12px}button:disabled{opacity:.5;cursor:default}button:focus-visible{outline:3px solid #8fc9ff}
    .dock{display:flex;align-items:center;gap:8px;justify-content:flex-end}.status{background:#152033;border:1px solid #384963;border-radius:12px;padding:8px 12px;max-width:230px;box-shadow:0 6px 24px #0005}.status small{display:block;color:#b8c9e4;font-size:12px;overflow-wrap:anywhere}
    #play{width:56px;height:56px;border-radius:50%;font-size:23px;padding:0;box-shadow:0 5px 25px #0007;touch-action:none;background:#40516b}#play[data-running=true]{background:#2168d3;border:3px solid #88bbff}#play[data-phase=countdown]{background:#ad6700}#play[data-phase=paused]{background:#a94242}#play[data-phase=done],#play[data-phase=preview]{background:#217d58}
    #settings{width:34px;height:34px;padding:0;border-radius:50%}.panel{width:340px;max-width:calc(100vw - 30px);max-height:65vh;overflow:auto;background:#152033;border:1px solid #42516b;border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 12px 40px #0008}.panel[hidden]{display:none}
    .dock{max-width:calc(100vw - 16px)}.status{cursor:grab;touch-action:none;user-select:none;min-width:0}.dock button{flex-shrink:0}
    :host([data-edge=left]) .dock{flex-direction:row-reverse}.panel{position:absolute;right:0;margin:0;max-width:calc(100vw - 16px)}:host([data-edge=left]) .panel{right:auto;left:0}
    h3{margin:0 0 12px;font-size:17px}label{display:block;margin:10px 0 5px}textarea,input{width:100%;border:1px solid #50617a;border-radius:8px;background:#0c1525;color:#fff;padding:8px}textarea{min-height:120px;resize:vertical}.row{display:flex;gap:10px}.row label{flex:1}.hint{font-size:12px;color:#b8c9e4;margin:10px 0}.error{color:#ffc2b9;white-space:pre-wrap}details{margin:12px 0}summary{cursor:pointer}.rule{border-top:1px solid #42516b;padding:8px 0}.rule textarea{min-height:70px}.toolbar{display:flex;gap:8px;flex-wrap:wrap}#message{overflow-wrap:anywhere}
    .dock{position:relative;flex-direction:row!important;width:246px;height:58px;gap:10px;padding:7px 9px;border:1px solid #ffffff1c;border-radius:32px;background:#202226;box-shadow:0 4px 16px #0004;justify-content:flex-start}
    .status{padding:0;border:0;background:none;box-shadow:none;flex:1;min-width:0;max-width:none;text-align:left;border-radius:4px;color:#ededf0}
    #today{font-size:13px;font-weight:600;white-space:nowrap;letter-spacing:.1px}#label{display:block;color:#a1a5ae;font-size:11px;white-space:nowrap;font-weight:400}
    #play{width:34px;height:34px;font-size:17px;box-shadow:none;border:0;background:#343943;color:#d8e6ff}
    #play[data-running=true]{background:#315575;border:0}#play[data-phase=done],#play[data-phase=preview]{background:#314f43}
    #capacity{padding:0;width:38px;height:38px;border:0;border-radius:50%;background:conic-gradient(var(--ring-color,#7298bf) var(--ring,0%),#ffffff16 0);display:grid;place-items:center;flex-shrink:0}
    #capacity span{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#202226;font-size:10px;font-weight:600}
    #settings{width:22px;height:28px;position:absolute;right:7px;bottom:-27px;opacity:0;pointer-events:none;border:0;background:#292c31;font-size:13px;transition:opacity .12s}
    :host(:hover) #settings,:host(:focus-within) #settings{opacity:1;pointer-events:auto}#settings:focus-visible{opacity:1;pointer-events:auto}
    #notice{position:absolute;top:calc(100% + 7px);right:30px;max-width:240px;border:1px solid #80574d;background:#352a28;color:#ffd7cc;border-radius:10px;padding:8px 10px;font-size:12px}#notice[hidden]{display:none}
    #message{font-size:12px;line-height:1.6;color:#aeb7c4;margin:6px 0}.panel{background:#202226;border-color:#41444c;border-radius:16px;box-shadow:0 12px 40px #0006}
    .panel header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.panel header h3{margin:0}.close{background:none;border:0;padding:0 5px;font-size:20px;color:#aaa}
    .metric{border:1px solid #ffffff14;border-radius:12px;padding:12px;background:#ffffff04;margin:10px 0}.metric strong{display:block;font-size:26px;letter-spacing:-.6px;margin:3px 0}.muted{color:#a9adb6;font-size:12px}.split{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#adb4c0}
    .range{display:flex;gap:4px;margin:12px 0}.range button{font-size:12px;padding:5px 10px;border:0;background:#2c3036}.range button[aria-pressed=true]{background:#395a78}
    #chart{display:flex;align-items:flex-end;gap:5px;height:78px;margin:12px 0 4px;border-bottom:1px solid #5555}.bar{flex:1;min-width:2px;background:#678db4;border-radius:3px 3px 0 0}
    table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:8px 2px;border-bottom:1px solid #ffffff10}th:first-child,td:first-child{text-align:left}th{color:#aaa;font-weight:400}
    #history-list{max-height:220px;overflow:auto}.stat-tabs{display:flex;gap:8px}.stat-tabs button{background:none;border:0;color:#aeb7c4;padding:4px 8px;border-radius:0}.stat-tabs button[aria-selected=true]{color:#a8c9ef;border-bottom:2px solid #7298bf}
    .inline-check{display:flex;align-items:center;gap:8px;font-size:12px}.inline-check input{width:auto}input[type=date]{font-size:12px}#stats-panel{width:350px}#drag-hint{font-size:11px;color:#969ca5}

    :host{--surface:#191714;--accent:#c8ad79;--ink:#f1eee7;--muted:#aaa59b;--border:#494238;--field:#12110f;color:var(--ink)}
    :host([data-theme=ice]){--surface:#171b20;--accent:#91c8ef;--ink:#eef3f8;--muted:#9da9b5;--border:#35434f;--field:#101419}
    :host([data-theme=lavender]){--surface:#211d28;--accent:#b7a2d5;--ink:#f2eef7;--muted:#aaa1b8;--border:#494051;--field:#17141d}
    :host([data-theme=mint]){--surface:#141f1b;--accent:#87ceb0;--ink:#edf5f0;--muted:#9eafa6;--border:#344b40;--field:#0f1713}
    :host([data-theme=silver]){--surface:#191919;--accent:#c5c7cb;--ink:#f1f1f2;--muted:#a6a6ac;--border:#3b3b40;--field:#111112}
    .dock{height:48px;padding:6px 10px;gap:10px;background:var(--surface);border-color:var(--border);box-shadow:0 3px 12px #0003}
    .status{color:var(--ink)}#label,.hint,.muted,.split,#message{color:var(--muted)}
    #capacity{width:32px;height:32px}#capacity span{width:28px;height:28px;background:var(--surface);color:var(--ink);font-size:9px}
    #play,#play[data-running=true],#play[data-phase=done],#play[data-phase=preview]{width:30px;height:30px;background:transparent;border:0;color:var(--accent);box-shadow:none}
    #play[data-phase=countdown]{background:transparent;color:#e2bd7a}#play[data-phase=paused]{background:transparent;color:#eda398}
    #play:hover{background:#ffffff0c}#settings,.panel{background:var(--surface);border-color:var(--border);color:var(--ink)}
    .panel button{background:var(--field);border-color:var(--border);color:var(--ink)}.panel .close{background:none}
    input,textarea,select{background:var(--field);color:var(--ink);border:1px solid var(--border)}
    select{font:inherit;width:100%;padding:9px;border-radius:8px;cursor:pointer}button:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .bar{background:var(--accent)}.range button[aria-pressed=true]{background:var(--border);color:var(--ink)}
    .stat-tabs button[aria-selected=true]{color:var(--accent);border-bottom-color:var(--accent)}.rule{border-color:var(--border)}
    #today{font-size:12px;letter-spacing:0}.dock{width:270px}.range{flex-wrap:wrap}.range #reset-today{margin-left:auto;padding:5px 7px}

    :host{pointer-events:none}button,.panel{pointer-events:auto}
    #scene{position:relative;width:270px;height:48px}
    #mascot,.ornament,.mist,.base-orbit,#rounds,#today-short,#today-stack,.divider{display:none}
    #capacity canvas{display:none}
    :host([data-pet=true]){--scene-w:410;--scene-h:326;width:calc(var(--scene-w) * 1px * var(--ui-scale,1));height:calc(var(--scene-h) * 1px * var(--ui-scale,1))}
    :host([data-pet=true][data-layout=platform]){--scene-w:330;--scene-h:310}
    :host([data-pet=true][data-layout=tablet]){--scene-w:330;--scene-h:310}
    :host([data-pet=true]) #scene{position:absolute;left:0;top:0;width:calc(var(--scene-w) * 1px);height:calc(var(--scene-h) * 1px);transform:scale(var(--ui-scale,1));transform-origin:top left;isolation:isolate}
    :host([data-pet=true]) .dock{position:absolute;inset:0;width:100%;height:100%;display:block;padding:0;border:0;background:none;box-shadow:none;max-width:none;pointer-events:none}
    :host([data-pet=true]) .panel{z-index:10}
    :host([data-pet=true]) #mascot{display:block;position:absolute;width:180.32px;height:202.4px;left:32px;bottom:81px;transform:scale(1.04);transform-origin:bottom left;--frame-x:31;--head-angle:.35deg;--tail-angle:3deg;--lift:-1.5px;pointer-events:none;z-index:2}
    :host([data-pet=true]) #mascot[data-state=working]{--frame-x:423}:host([data-pet=true]) #mascot[data-state=done]{--frame-x:815}
    #mascot .part{position:absolute;background-image:var(--character-v2);background-repeat:no-repeat;pointer-events:none}
    #pet-body,#pet-head{width:180.32px;height:202.4px;left:0;top:0;background-size:576.84px 576.84px;background-position:calc(var(--frame-x) * -.46px) -7.36px}
    #pet-body{clip-path:inset(56.5% 0 0 0)}
    #pet-head{clip-path:inset(0 0 42.8% 0);transform-origin:52% 57%;animation:baili-head 12s ease-in-out infinite}
    #pet-tail{width:125.44px;height:105.6px;left:-28px;top:94px;background-size:401.28px 401.28px;background-position:calc(var(--frame-x) * -.32px) -163.2px;transform-origin:80% 75%;animation:baili-tail 8s ease-in-out infinite}
    #pet-ring,#pet-ring-back{width:164.64px;height:56.7px;left:9px;top:139px;background-size:526.68px 526.68px;background-position:calc(var(--frame-x) * -.42px) -409.5px;transform-origin:center;animation:baili-ring 6s ease-in-out infinite;rotate:5deg}
    #pet-touch{position:absolute;left:45px;top:61px;width:85px;height:68px;background:none;border:0;border-radius:45%;padding:0;pointer-events:auto;cursor:grab;touch-action:none}
    #pet-badge{position:absolute;right:4px;top:50px;color:#e0c58e;font-size:14px;pointer-events:none}
    #mascot[data-state=working] #pet-head{animation-name:baili-focus}
    #mascot[data-state=done] #pet-head{animation:baili-nod 1.4s ease-in-out 1}
    #mascot[data-greet=true] #pet-head{animation:baili-greet 1.2s ease-in-out 1}
    @keyframes baili-head{0%,30%,65%,100%{transform:rotate(0)}40%,50%{transform:rotate(var(--head-angle))}75%,85%{transform:rotate(calc(-1 * var(--head-angle)))}}
    @keyframes baili-focus{0%,45%,100%{transform:rotate(0)}55%,72%{transform:rotate(.4deg)}}
    @keyframes baili-tail{0%,100%{transform:rotate(0)}50%{transform:rotate(var(--tail-angle))}}
    @keyframes baili-ring{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--lift))}}
    @keyframes baili-nod{0%,100%{transform:rotate(0)}40%{transform:rotate(.5deg)}}
    @keyframes baili-greet{0%,100%{transform:rotate(0)}45%{transform:rotate(-.6deg)}}
    :host([data-motion=lively]) #mascot{--head-angle:.6deg;--tail-angle:5deg;--lift:-2.5px}
    :host([data-motion=off]) #mascot .part{animation:none!important}
    :host([data-background=true]) #mascot .part{animation-play-state:paused!important}
    @media(prefers-reduced-motion:reduce){#mascot .part{animation:none!important}}
    :host([data-pet=true]) .ornament{display:block;position:absolute;left:154px;top:0;width:254px;height:254px;background:var(--art-astrolabe) center/100% 100% no-repeat;pointer-events:none}
    :host([data-pet=true]) .mist{display:block;position:absolute;width:400px;height:145px;left:0;bottom:10px;background-image:var(--jade-ui);background-size:837px 837px;background-position:-425px -553px;opacity:.55;pointer-events:none;z-index:-1}
    :host([data-pet=true]) .base-orbit{display:block;position:absolute;left:0;bottom:18px;width:410px;height:165px;background:var(--base-orbit) center/100% 100% no-repeat;pointer-events:none;z-index:-2}
    :host([data-pet=true]) #capacity{position:absolute;left:193px;top:39px;width:176px;height:176px;border:0;background:none;box-shadow:none;pointer-events:auto;overflow:visible}
    :host([data-pet=true]) #capacity canvas{display:block;position:absolute;width:100%;height:100%;inset:0;pointer-events:none}
    :host([data-pet=true]) #capacity span{position:relative;width:auto;height:auto;background:none;color:#fff0d6;font:38px/1 Georgia,'Times New Roman',serif;transform:translateY(-10px);text-shadow:0 1px 6px #0008}
    :host([data-pet=true]) #rounds{display:block;position:absolute;left:214px;top:143px;width:135px;text-align:center;color:#f0e5cf;font:15px/1.4 Georgia,'SimSun',serif;pointer-events:none}
    :host([data-pet=true]) .status{position:absolute;left:106px;top:238px;width:245px;height:45px;max-width:none;padding:0;border:0;background:none;box-shadow:none;border-radius:12px;text-align:center;color:#302638;display:grid;place-items:center;overflow:visible}
    :host([data-pet=true]) .status::before{content:'';position:absolute;inset:0;background-image:var(--jade-ui);background-size:534.2px 534.2px;background-position:-11.5px -115px;pointer-events:none;z-index:-1}
    :host([data-pet=true]) #today,:host([data-pet=true]) #label{display:none}
    :host([data-pet=true]) #today-short{display:block;font:600 16px/1.3 Georgia,'SimSun',serif;white-space:nowrap}
    :host([data-pet=true]) #play{position:absolute;left:354px;top:244px;width:48px;height:48px;border:0;border-radius:50%;background:none;color:#362b3c;box-shadow:none;overflow:visible;font-size:0}
    :host([data-pet=true]) #play::before{content:'';position:absolute;left:-1px;top:-12px;width:50px;height:91px;background-image:var(--jade-ui);background-size:200.64px 200.64px;background-position:-125.76px -7.68px;pointer-events:none;z-index:-1}
    :host([data-pet=true]) #play::after{content:'';display:block;width:23px;height:23px;position:absolute;left:calc(50% - 11.5px);top:calc(50% - 11.5px);background:currentColor;mask:var(--icon-play) center/contain no-repeat;pointer-events:none}
    :host([data-pet=true]) #play[data-running=true]::after{mask-image:var(--icon-pause)}
    :host([data-pet=true]) #play[data-phase=done]::after,:host([data-pet=true]) #play[data-phase=preview]::after{mask-image:var(--icon-check)}
    :host([data-pet=true]) #play[data-phase=paused]::after{mask-image:var(--icon-alert)}
    :host([data-pet=true]) #play[data-phase=countdown]{font-size:18px;font-weight:600}
    :host([data-pet=true]) #play[data-phase=countdown]::after{display:none}
    :host([data-pet=true]) #play:hover{filter:brightness(1.1)}
    :host([data-pet=true]) #settings{position:absolute;left:380px;top:211px;bottom:auto;right:auto;width:22px;height:22px;border:0;background:transparent;border-radius:50%;color:#cbb17f;opacity:.55;pointer-events:auto;font-size:0}
    :host([data-pet=true]) #settings::after{content:'';display:block;position:absolute;inset:4px;background:currentColor;mask:var(--icon-settings) center/contain no-repeat}
    :host([data-pet=true]:hover) #settings,:host([data-pet=true]:focus-within) #settings{opacity:1}
    :host([data-pet=true]) #notice{top:100%;right:0;z-index:4}
    :host([data-pet=true][data-layout=platform]) #mascot{left:71.16px;bottom:98px;transform:none}
    :host([data-pet=true][data-layout=platform]) .ornament{left:0;top:180px;width:330px;height:130px;background-image:var(--art-platform)}
    :host([data-pet=true][data-layout=platform]) .mist{left:-5px;bottom:0;width:340px;height:123px;background-size:711px 711px;background-position:-361px -470px;opacity:.32}
    :host([data-pet=true][data-layout=platform]) .base-orbit{display:none}
    :host([data-pet=true][data-layout=platform]) .status{left:48px;top:229px;width:218px;height:31px;display:flex;align-items:center;justify-content:center;border-radius:0}
    :host([data-pet=true][data-layout=platform]) .status::before{display:none}
    :host([data-pet=true][data-layout=platform]) #today-short{font-size:15px}
    :host([data-pet=true][data-layout=platform]) #play{left:270px;top:232px;width:26px;height:26px;border-radius:4px}
    :host([data-pet=true][data-layout=platform]) #play::before{display:none}
    :host([data-pet=true][data-layout=platform]) #play::after{width:17px;height:17px;left:5px;top:4px}
    :host([data-pet=true][data-layout=platform]) #capacity{left:48px;top:278px;width:124px;height:11px;border-radius:6px;background:#a18bb540;display:block}
    :host([data-pet=true][data-layout=platform]) #capacity span{position:absolute;left:134px;top:-4px;transform:none;font:15px/20px Georgia,serif;white-space:nowrap}
    :host([data-pet=true][data-layout=platform]) #rounds{left:222px;top:274px;width:63px;font-size:13px;line-height:20px}
    :host([data-pet=true][data-layout=platform]) #settings{left:291px;top:274px;width:18px;height:18px;background:transparent;color:#d5bc8c}
    :host([data-pet=true][data-layout=platform]) .divider.first{display:block;position:absolute;left:263px;top:235px;height:20px;border-left:1px solid #6a526c70}
    :host([data-pet=true][data-layout=tablet]) #mascot{left:28px;bottom:65px;transform:none}
    :host([data-pet=true][data-layout=tablet]) .ornament{left:215px;top:0;width:111px;height:310px;background-image:var(--art-tablet);background-size:170% 100%}
    :host([data-pet=true][data-layout=tablet]) .base-orbit{display:none}
    :host([data-pet=true][data-layout=tablet]) .mist{left:-6px;bottom:12px;width:300px;height:109px;background-size:627px 627px;background-position:-319px -415px;opacity:.45}
    :host([data-pet=true][data-layout=tablet]) #capacity{left:233px;top:24px;width:75px;height:75px}
    :host([data-pet=true][data-layout=tablet]) #capacity span{font-size:24px;transform:none}
    :host([data-pet=true][data-layout=tablet]) .status{left:223px;top:114px;width:95px;height:67px;display:block;color:#f3e8da}
    :host([data-pet=true][data-layout=tablet]) .status::before,:host([data-pet=true][data-layout=tablet]) #today-short{display:none}
    :host([data-pet=true][data-layout=tablet]) #today-stack{display:flex;flex-direction:column;gap:1px;text-align:center;font:13px/1.3 Georgia,'SimSun',serif}
    #today-number{font:25px/1.2 Georgia,serif;white-space:nowrap}#today-stack small{font:12px/1.3 Georgia,serif;color:inherit}
    :host([data-pet=true][data-layout=tablet]) #rounds{left:226px;top:191px;width:90px;font-size:15px}
    :host([data-pet=true][data-layout=tablet]) #play{left:237px;top:216px;width:66px;height:23px;border-radius:12px}
    :host([data-pet=true][data-layout=tablet]) #play::before{left:0;top:0;width:66px;height:23px;background-size:150.48px 150.48px;background-position:-4.68px -101.4px}
    :host([data-pet=true][data-layout=tablet]) #play::after{width:17px;height:17px;left:25px;top:3px}
    :host([data-pet=true][data-layout=tablet]) .divider{display:block;position:absolute;left:232px;width:77px;height:1px;background:#c8ab7460;pointer-events:none}
    :host([data-pet=true][data-layout=tablet]) .divider.first{top:108px}:host([data-pet=true][data-layout=tablet]) .divider.second{top:184px}
    :host([data-pet=true][data-layout=tablet]) #settings{left:305px;top:218px;width:18px;height:18px;background:transparent;color:#d6bf8f}
    :host([data-tokens=false]) #rounds{top:143px}


    :host([data-tokens=false][data-layout=tablet]) #today-stack{display:none}
    :host([data-pet=true][data-tokens=false][data-layout=tablet]) #today-short{display:block;white-space:normal;font-size:14px}

    .constellation{display:none}
    :host([data-pet=true]) .constellation{display:block;position:absolute;left:8px;top:49px;width:79px;height:20px;background-image:var(--star-details);background-size:212.88px 106.44px;background-position:-27px -23.64px;opacity:.65;pointer-events:none}
    :host([data-pet=true][data-layout=platform]) .constellation{left:236px;top:44px}
    :host([data-pet=true][data-layout=tablet]) .constellation{left:13px;top:52px}
    :host([data-pet=true][data-layout=tablet]) .divider{height:5px;background-color:transparent;background-image:var(--star-details);background-size:102.892px 51.446px;background-position:-13.05px -39.556px}

    :host([data-pet=true]) #play,:host([data-pet=true]) .status{z-index:1}
    :host([data-pet=true][data-layout=tablet]) .ornament{left:218.5px;width:104px}

    #console{width:360px;height:540px;display:flex;flex-direction:column;gap:10px;padding:14px;overflow:hidden;z-index:20}
    #console[hidden],#panel[hidden],#stats-panel[hidden]{display:none}
    #console header{flex:none;margin:0}#console header h3{font-size:15px}#console header small{font-size:11px;color:var(--muted)}
    .console-tabs{display:flex;gap:6px;flex:none;border-bottom:1px solid var(--border);padding-bottom:9px}
    .console-tabs button{flex:1;padding:7px;font-size:13px;background:transparent;border:1px solid transparent}
    .console-tabs button[aria-selected=true]{background:var(--field);border-color:var(--border);color:var(--accent)}
    #panel,#stats-panel{position:static;width:100%;min-height:0;flex:1;overflow:auto;padding:0 5px 0 0;scrollbar-width:thin}
    .diagnosis{background:var(--field);border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:10px}
    .diagnosis p{margin:0 0 8px;font-size:12px;color:var(--muted)}.diagnosis button{font-size:12px;padding:5px 8px}

    /* Align live type inside ornamental safe areas at every scene scale. */
    :host([data-pet=true]) #rounds{font-variant-numeric:tabular-nums;white-space:nowrap;display:flex;align-items:center;justify-content:center;height:24px;line-height:24px}
    :host([data-pet=true]) #today-short{line-height:24px;font-variant-numeric:tabular-nums}
    :host([data-pet=true][data-layout=astrolabe]) #rounds{top:139px}
    :host([data-pet=true][data-layout=platform]) #capacity{top:272px}
    :host([data-pet=true][data-layout=platform]) #capacity span{top:-6px;height:24px;line-height:24px;display:flex;align-items:center;justify-content:center;width:40px}
    :host([data-pet=true][data-layout=platform]) #rounds{top:265px;height:24px;line-height:24px;left:223px;width:66px}
    :host([data-pet=true][data-layout=platform]) #settings{top:269px}
    :host([data-pet=true][data-layout=tablet]) .status{top:110px;height:65px}
    :host([data-pet=true][data-layout=tablet]) #today-stack{gap:2px;line-height:16px}
    :host([data-pet=true][data-layout=tablet]) #today-number{line-height:30px}
    :host([data-pet=true][data-layout=tablet]) .divider.second{top:179px}
    :host([data-pet=true][data-layout=tablet]) #rounds{top:185px;height:22px;line-height:22px}
    :host([data-pet=true][data-layout=tablet]) #play{top:212px}
    :host([data-pet=true][data-layout=tablet]) #settings{top:214px}

    :host([data-pet=true]) #capacity #capacity-value,:host([data-pet=true]) #rounds,:host([data-pet=true]) #today-short,:host([data-pet=true]) #today-number{font-family:'Segoe UI','Microsoft YaHei',Arial,sans-serif!important;font-variant-numeric:lining-nums tabular-nums;letter-spacing:0;font-style:normal}
    :host([data-pet=true]) #capacity #capacity-value{font-weight:500}
    :host([data-pet=true]) #today-number{font-weight:600}
    .size-control{display:flex;align-items:center;gap:10px}.size-control input[type=range]{flex:1;min-width:0;padding:0;accent-color:var(--accent);cursor:pointer}.size-control button{padding:5px 9px;font-size:12px}#pet-size-value{float:right;color:var(--accent);font-variant-numeric:tabular-nums}

    #pet-ring-back{clip-path:polygon(0 0,100% 0,100% 38%,0 60%)}
    #pet-ring{clip-path:polygon(0 60%,100% 38%,100% 100%,0 100%)}
  </style>
  <section class="panel" id="console" hidden aria-label="自动续聊控制面板">
    <header><h3>自动续聊 <small>1.6.1</small></h3><button id="close-console" class="close" aria-label="关闭面板">×</button></header>
    <nav class="console-tabs" role="tablist" aria-label="控制面板"><button id="console-settings" role="tab" aria-controls="panel" aria-selected="true">续聊设置</button><button id="console-tokens" role="tab" aria-controls="stats-panel" aria-selected="false">Token 估算</button></nav>
    <section id="panel" hidden role="tabpanel" aria-labelledby="console-settings">
    <div class="diagnosis"><p id="composer-status">输入框状态待检查</p><div class="toolbar"><button id="pick-input">手动定位输入框</button><button id="inspect-input">重新检查</button></div></div>
    <div id="message"></div><label class="inline-check"><input id="notify-enabled" type="checkbox" checked>当前对话运行结束时通知（无需开启循环）</label><div class="toolbar"><button id="test-notification">发送测试通知</button></div><p id="notify-result" class="hint">等待停止按钮消失、运行标记结束、输入框恢复可用并稳定 4 秒后通知。</p>
    <label for="layout">白璃仪表盘</label><select id="layout"><option value="astrolabe">B · 星盘罗仪</option><option value="platform">C · 白玉阵台</option><option value="tablet">D · 悬浮玉简</option></select><label for="theme">菜单配色</label><select id="theme" aria-label="浮窗主题"><option value="gold">暖炭金</option><option value="ice">深灰冰蓝</option><option value="lavender">烟紫灰</option><option value="mint">墨绿薄荷</option><option value="silver">极简银白</option></select><p class="hint">选择后立即生效并自动保存，已打开的聊天页同步切换。</p>
    <label class="inline-check"><input type="checkbox" id="show-pet" checked>白璃宠物浮窗</label>
    <label for="pet-size">浮窗大小 <output id="pet-size-value" for="pet-size">100%</output></label><div class="size-control"><input id="pet-size" type="range" min="40" max="150" step="1" value="100" aria-label="浮窗大小百分比"><button id="reset-size" type="button">100%</button></div><p class="hint">拖动即时预览，松开自动保存；40%–150%。</p>
    <label for="pet-motion">白璃动效</label><select id="pet-motion"><option value="gentle">轻柔</option><option value="lively">活泼</option><option value="off">关闭</option></select>
    <p class="hint">轻触白璃轻动回应，拖动脸部或数据条移动。后台暂停装饰动画，续聊不受影响。关闭宠物可恢复简洁浮窗。</p>
    <label for="text">每次发送的文字</label><textarea id="text" maxlength="100000">继续</textarea>
    <div class="row"><label>结束后等几秒<input id="delay" type="number" min="1" max="3600" value="3"></label><label>发送几次（0 不限）<input id="limit" type="number" min="0" max="10000" value="5"></label></div>
    <p class="hint">默认即可用：继续 · 等 3 秒 · 5 次。若当前回复已结束，开始后直接倒计时；仍在生成则先等待。点圆钮开始，再点暂停。</p>
    <details><summary>高级：每轮不同文字</summary><div id="rules"></div><button id="add">＋ 添加一轮</button></details>
    <div class="toolbar"><button id="save">保存并收起</button><button id="preview">仅填入测试</button><button id="stop">结束本次循环</button></div>
    <label class="inline-check"><input type="checkbox" id="show-tokens" checked>显示 Token 估算（统计仍在本机累计）</label>
    <p id="error" class="error"></p><p class="hint">已有草稿不会被覆盖；切换聊天自动暂停。刷新后不会擅自继续发送。</p>
  </section>
  <section id="stats-panel" hidden role="tabpanel" aria-labelledby="console-tokens">
    <div class="stat-tabs"><button id="tab-current" aria-selected="false">当前对话</button><button id="tab-daily" aria-selected="true">每日统计</button></div>
    <div id="current-view" hidden><div class="metric"><span class="muted">已观察对话文本</span><strong id="chat-total">—</strong><div class="split"><span id="chat-input"></span><span id="chat-output"></span></div></div><p class="hint" id="coverage"></p>
    <label for="capacity-limit">参考容量上限 / Token</label><input id="capacity-limit" type="number" min="0" max="10000000" step="1000" placeholder="未设置，不显示百分比"><p class="hint">自行填写参考值；0 表示未设置。此值不是官方额度，适用于本机所有聊天。</p><button id="save-capacity">保存容量上限</button><p id="capacity-result" class="hint"></p></div>
    <div id="daily-view"><div class="metric"><span class="muted">今日累计 · 新增可见文本</span><strong id="day-total">—</strong><div class="split"><span id="day-input"></span><span id="day-output"></span></div></div>
    <div class="range"><button data-days="7" aria-pressed="true">近 7 天</button><button data-days="30" aria-pressed="false">近 30 天</button><button data-days="0" aria-pressed="false">全部</button><button id="reset-today" title="仅归零今天的输入和回复估算；保留历史和去重记录">重置当天计数</button></div><p id="reset-result" class="hint" role="status"></p>
    <div class="row"><label>开始日期<input id="from-date" type="date"></label><label>结束日期<input id="to-date" type="date"></label></div>
    <div id="chart" aria-label="所选日期用量趋势"></div><div class="split"><span id="chart-start"></span><span id="chart-end"></span></div>
    <p id="range-total" class="hint"></p><div id="history-list"><table><thead><tr><th>日期</th><th>输入</th><th>回复</th><th>合计</th></tr></thead><tbody id="history"></tbody></table></div><button id="export" style="margin-top:12px">导出所选 CSV</button></div>
    <p id="stats-error" class="error"></p><p class="hint">≈ 可见文本估算，非实际账单或剩余额度。只统计扩展观察到的新增文本；首次加载旧历史不算今日。日期按电脑本地时区。仅本机保存，不存正文，不连接 DSH 白璃服务。</p>
    <details><summary class="muted">统计方法与范围</summary><p class="hint">启发式估算：ASCII 每字符 0.25，汉字/日文/韩文每字符 1.5，其他字符每字符 2，向上取整。未使用模型分词器。隐藏推理、工具调用、图片音频及重复上下文未计入。相同消息按最高已观察长度记录；编辑缩短不回退，重新生成仅识别到新消息标识时另计。容量是历次观察文本累计，可能包含旧分支，不等于当前请求上下文。离线、休眠和未打开页面的活动无法补算。</p></details>
  </section>
  </section>
  <div id="scene"><div class="constellation" aria-hidden="true"></div><div class="base-orbit" aria-hidden="true"></div><div class="mist" aria-hidden="true"></div><div id="mascot" data-state="idle" aria-hidden="false"><div id="pet-tail" class="part"></div><div id="pet-ring-back" class="part"></div><div id="pet-body" class="part"></div><div id="pet-head" class="part"></div><div id="pet-ring" class="part"></div><button id="pet-touch" aria-label="轻触白璃，拖动可移动浮窗" title="白璃 · 点击轻动，拖动移动"></button><span id="pet-badge"></span></div>
  <div class="dock"><div class="ornament" aria-hidden="true"></div><button id="capacity" aria-label="查看对话容量估算"><canvas id="capacity-chart" aria-hidden="true"></canvas><span id="capacity-value">—</span></button><button class="status" id="stats-toggle" title="点击查看用量；拖动可贴边"><span id="today-short" aria-hidden="true"></span><span id="today-stack" aria-hidden="true"><span>今日</span><strong id="today-number"></strong><small>Token</small></span><div id="today">今日 ≈0</div><span id="label">已完成 0/5</span></button><span id="rounds" aria-hidden="true"></span><span class="divider first" aria-hidden="true"></span><span class="divider second" aria-hidden="true"></span><button id="play" aria-label="开始自动续聊" title="点击开始；拖动可移动">▶</button><button id="settings" aria-label="自动续聊设置" title="设置">⚙</button><div id="notice" hidden></div></div></div>`;
  document.documentElement.append(host);
  const $ = id => root.getElementById(id);
  let saved = {text:'继续',delay:3,limit:5,rules:[]}, loaded = false, busy = false, localError = '', moving = null, suppressClick = false;
  let position={edge:'right',y:0.75};
  let prefs={capacity:0,show:true},statTab='daily',statKey='',historyRows=[];
  let petPrefs={show:true,motion:'gentle',size:'normal'},greetTimer;
  const atlas=chrome.runtime?.getURL?chrome.runtime.getURL('assets/baili/atlas.png'):'assets/baili/atlas.png';
  host.style.setProperty('--baili-atlas',`url("${atlas}")`);
  function applyPet(value){const legacy={small:85,normal:100,large:115}[value?.size]||100,scale=Number.isFinite(value?.scale)?Math.max(40,Math.min(150,Math.round(value.scale))):legacy;petPrefs={scale,show:value?.show!==false,motion:['gentle','lively','off'].includes(value?.motion)?value.motion:'gentle'};host.style.setProperty('--pet-scale',String(scale/100));$('pet-size').value=String(scale);$('pet-size-value').textContent=scale+'%';$('pet-size').setAttribute('aria-valuetext',scale+'%');host.dataset.pet=String(petPrefs.show);host.dataset.motion=petPrefs.motion;$('show-pet').checked=petPrefs.show;$('pet-motion').value=petPrefs.motion;}

  applyPet(petPrefs);
  const visualAssets={'character-v2':'baili/character-v2.png','jade-ui':'baili/jade-ui.png','star-details':'baili/star-details.png','base-orbit':'baili/base-orbit.png','icon-play':'icons/player-play-filled.svg','icon-pause':'icons/player-pause-filled.svg','icon-check':'icons/check.svg','icon-alert':'icons/alert-circle.svg','icon-settings':'icons/settings.svg'};
  for(const [key,file] of Object.entries(visualAssets)){const path='assets/'+file;host.style.setProperty('--'+key,`url("${chrome.runtime?.getURL?chrome.runtime.getURL(path):path}")`);}

  for(const name of ['astrolabe','platform','tablet']){const path='assets/baili/'+name+'.png';host.style.setProperty('--art-'+name,`url("${chrome.runtime?.getURL?chrome.runtime.getURL(path):path}")`);}
  function applyLayout(value){const layout=['astrolabe','platform','tablet'].includes(value)?value:'astrolabe';host.dataset.layout=layout;$('layout').value=layout;if(loaded)render();}
  applyLayout('astrolabe');
  $('layout').onchange=async()=>{const old=host.dataset.layout;applyLayout($('layout').value);place();try{await chrome.storage.local.set({chatContinueLayout:host.dataset.layout});}catch(e){applyLayout(old);place();fail(e);}};

  function visibility(){host.dataset.background=String(document.hidden);}
  document.addEventListener('visibilitychange',visibility);visibility();
  async function savePet(){const old={...petPrefs},next={show:$('show-pet').checked,motion:$('pet-motion').value,scale:Number($('pet-size').value)};applyPet(next);place();try{await chrome.storage.local.set({chatContinuePet:next});}catch(e){applyPet(old);fail(e);}}
  $('show-pet').onchange=savePet;$('pet-motion').onchange=savePet;$('pet-size').onchange=savePet;
  $('pet-size').oninput=()=>{applyPet({...petPrefs,scale:Number($('pet-size').value)});place();};
  $('reset-size').onclick=()=>{$('pet-size').value='100';savePet();};
  $('pet-touch').onclick=()=>{if(suppressClick){suppressClick=false;return;}clearTimeout(greetTimer);$('mascot').dataset.greet='true';greetTimer=setTimeout(()=>{$('mascot').dataset.greet='false';},1250);};
  const themes=['gold','ice','lavender','mint','silver'];
  function applyTheme(value){const theme=themes.includes(value)?value:'gold';host.dataset.theme=theme;$('theme').value=theme;}
  applyTheme('gold');
  $('theme').onchange=async()=>{const previous=host.dataset.theme;const theme=$('theme').value;applyTheme(theme);try{await chrome.storage.local.set({chatContinueTheme:theme});}catch(e){applyTheme(previous);fail(e);}};
  chrome.storage.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes.chatContinueNotify)$('notify-enabled').checked=changes.chatContinueNotify.newValue?.enabled!==false;if(area==='local'&&changes.chatContinueLayout){applyLayout(changes.chatContinueLayout.newValue);place();}if(area==='local'&&changes.chatContinueTheme)applyTheme(changes.chatContinueTheme.newValue);if(area==='local'&&changes.chatContinuePet){applyPet(changes.chatContinuePet.newValue);place();}});
  const fmt=n=>n>=1000000?(n/1000000).toFixed(2)+'m':n>=1000?(n/1000).toFixed(1)+'k':Math.round(n).toLocaleString();
  const put=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
  const clamp=(n,min,max)=>Math.max(min,Math.min(Math.max(min,max),n));
  function place(){
    const sceneWidth=host.dataset.layout==='platform'?330:host.dataset.layout==='tablet'?330:410;
    const uiScale=Math.min(petPrefs.scale/100,Math.max(.35,(innerWidth-16)/sceneWidth));
    host.style.setProperty('--ui-scale',String(uiScale));
    if(moving)return;
    host.dataset.edge=position.edge;host.style.bottom='auto';
    host.style.left=position.edge==='left'?'8px':'auto';host.style.right=position.edge==='right'?'8px':'auto';
    $('console').hidden=$('panel').hidden&&$('stats-panel').hidden;
    $('console-settings').setAttribute('aria-selected',String(!$('panel').hidden));
    $('console-tokens').setAttribute('aria-selected',String(!$('stats-panel').hidden));
    const height=host.offsetHeight||56, travel=Math.max(0,innerHeight-height-16);
    host.style.top=(8+position.y*travel)+'px';
    const r=host.getBoundingClientRect(), below=innerHeight-r.bottom-16, above=r.top-16;
    const panel=$('console'),space=Math.max(above,below),overlay=space<260;
    panel.style.position=overlay?'fixed':'absolute';
    panel.style.top=overlay?'8px':below>=above?'calc(100% + 8px)':'auto';
    panel.style.bottom=overlay?'auto':below>=above?'auto':'calc(100% + 8px)';
    panel.style.left=position.edge==='left'?(overlay?'8px':'0'):'auto';panel.style.right=position.edge==='right'?(overlay?'8px':'0'):'auto';
    panel.style.maxHeight=Math.max(80,overlay?innerHeight-16:space)+'px';
  }
  function addRule(rule = {}) {
    const row = document.createElement('div'); row.className='rule';
    row.innerHTML='<div class="row"><label>第几次<input class="round" type="number" min="1" max="10000"></label><label>等待秒数<input class="wait" type="number" min="1" max="3600" placeholder="默认"></label></div><textarea maxlength="100000" aria-label="本轮文字"></textarea><button type="button">移除此规则</button>';
    row.querySelector('.round').value=rule.round??($('rules').children.length+1);
    row.querySelector('.wait').value=rule.delay??'';row.querySelector('textarea').value=rule.text??'';
    row.querySelector('button').onclick=()=>row.remove();$('rules').append(row);
  }
  function populate(){ $('text').value=saved.text;$('delay').value=saved.delay;$('limit').value=saved.limit;$('rules').replaceChildren();saved.rules.forEach(addRule); }
  function draft(){return C.validate({text:$('text').value,delay:$('delay').value,limit:$('limit').value,rules:[...$('rules').children].map(r=>({round:r.querySelector('.round').value,delay:r.querySelector('.wait').value,text:r.querySelector('textarea').value}))});}
  async function save(){ const next=draft();await chrome.storage.local.set({chatContinueConfig:next});saved=next; }
  function fail(e){localError=e.message||String(e);$('error').textContent=localError;render();}
  function render(){
    const s=api.status(), running=['watching','countdown','filling','await-start','await-end'].includes(s.phase);
    $('mascot').dataset.state=running?'working':s.phase==='done'?'done':'idle';$('pet-badge').textContent=localError||s.phase==='paused'?'?':s.phase==='stopped'?'z':'';
    const labels={idle:'点击开始',stopped:'已停止',paused:'已暂停',watching:'等待回复结束',countdown:'即将发送',filling:'正在核对文字','await-start':'确认发送中','await-end':'等待本轮回复',done:'本次完成',preview:'填入测试完成'};
    $('play').textContent=localError?'!':s.phase==='countdown'?String(s.remaining):running?'Ⅱ':s.phase==='done'||s.phase==='preview'?'✓':'▶';
    $('play').dataset.running=String(running);$('play').dataset.phase=localError?'paused':s.phase;
    $('play').disabled=!loaded||busy;$('play').setAttribute('aria-label',running?'暂停自动续聊':s.canResume?'恢复自动续聊':'开始自动续聊');
    const label=`已完成 ${s.completed||0}/${(s.limit??saved.limit)||'∞'}${running?' · 运行中':s.phase==='paused'?' · 暂停':''}`;
    const msg=localError||(s.phase==='idle'?`${saved.text.length>8?saved.text.slice(0,8)+'…':saved.text} · 等 ${saved.delay} 秒 · ${saved.limit||'不限'} 次 · ⚙ 设置`:s.reason);
    if($('label').textContent!==label)$('label').textContent=label;
    const rounds=`${s.completed||0}/${(s.limit??saved.limit)||'∞'} 轮`;
    put('rounds',host.dataset.layout==='astrolabe'?'已完成 '+rounds:rounds);
    $('rounds').title=label;
    $('rounds').style.fontSize=rounds.length>10?(host.dataset.layout==='platform'?'10px':host.dataset.layout==='tablet'?'12px':'13px'):'';
    if($('message').textContent!==msg)$('message').textContent=msg;
    $('play').title=`${labels[s.phase]||s.phase}：${msg}`;
    const warning=localError||(s.phase==='paused'?s.reason:'');$('notice').hidden=!warning;put('notice',warning);
    $('preview').disabled=running;$('save').disabled=running;
    $('pick-input').disabled=running;$('inspect-input').disabled=running;
    const observed=s.observed;
    put('composer-status',observed?`输入框：${observed.composer?'已找到':'尚未唯一定位'} · 候选 ${observed.candidates??'?'} 个${observed.manual?' · 已手动绑定':''}`:'点击重新检查，可查看当前输入框识别状态');
    renderStats();
    place();
  }
  $('play').onclick=async()=>{
    if(suppressClick){suppressClick=false;return;} if(busy||!loaded)return;
    busy=true;localError='';$('error').textContent='';
    try{const s=api.status();if(['watching','countdown','filling','await-start','await-end'].includes(s.phase))api.action('pause');else if(s.canResume)api.action('resume');else{if(!$('panel').hidden)await save();else saved=C.validate((await chrome.storage.local.get('chatContinueConfig')).chatContinueConfig||saved);api.action('start',saved);$('panel').hidden=true;}}catch(e){fail(e);}finally{busy=false;render();}
  };
  chrome.storage.local.get('chatContinueNotify').then(r=>{$('notify-enabled').checked=r.chatContinueNotify?.enabled!==false;}).catch(()=>{});
  $('notify-enabled').onchange=async()=>{try{await chrome.storage.local.set({chatContinueNotify:{enabled:$('notify-enabled').checked}});put('notify-result',$('notify-enabled').checked?'已开启独立监听；无需启动循环':'桌面通知已关闭');}catch(e){fail(e);}};
  $('test-notification').onclick=async()=>{try{const r=await chrome.runtime.sendMessage({namespace:'chat-continue-notify',action:'test'});if(!r?.ok)throw Error(r?.error||'通知未发送');put('notify-result','测试通知已提交；若未显示，请检查浏览器与 Windows 通知设置。');}catch(e){put('notify-result',e.message);}};
  function closeConsole(){$('panel').hidden=true;$('stats-panel').hidden=true;place();}
  async function openSettings(){try{if($('console').hidden){saved=C.validate((await chrome.storage.local.get('chatContinueConfig')).chatContinueConfig||saved);populate();}try{api.action('status');}catch{}$('stats-panel').hidden=true;$('panel').hidden=false;render();}catch(e){fail(e);}}
  $('settings').onclick=()=>{if(!$('panel').hidden)closeConsole();else openSettings();};
  $('console-settings').onclick=openSettings;$('console-tokens').onclick=()=>openStats(statTab);
  $('close-console').onclick=closeConsole;
  $('pick-input').onclick=()=>{try{localError='';$('error').textContent='';api.action('pick');closeConsole();render();}catch(e){fail(e);}};
  $('inspect-input').onclick=()=>{try{api.action('status');render();}catch(e){fail(e);}};
  $('save').onclick=async()=>{try{await save();localError='';$('error').textContent='';$('panel').hidden=true;render();}catch(e){fail(e);}};
  $('preview').onclick=async()=>{try{await save();localError='';api.action('preview',saved);$('panel').hidden=true;render();}catch(e){fail(e);}};
  $('stop').onclick=()=>{localError='';api.action('stop');render();};
  $('add').onclick=()=>{if($('rules').children.length<200)addRule();};
  for(const grip of [$('play'),root.querySelector('.status'),$('pet-touch')]){
    grip.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=host.getBoundingClientRect();moving={x:e.clientX,y:e.clientY,left:r.left,top:r.top};suppressClick=false;grip.setPointerCapture(e.pointerId);});
    grip.addEventListener('pointermove',e=>{if(!moving)return;const dx=e.clientX-moving.x,dy=e.clientY-moving.y;if(Math.hypot(dx,dy)<6&&!suppressClick)return;suppressClick=true;host.style.right='auto';host.style.bottom='auto';host.style.left=clamp(moving.left+dx,8,innerWidth-host.offsetWidth-8)+'px';host.style.top=clamp(moving.top+dy,8,innerHeight-host.offsetHeight-8)+'px';});
    grip.addEventListener('pointerup',()=>{if(!moving)return;const dragged=suppressClick;moving=null;if(dragged){const r=host.getBoundingClientRect();position={edge:r.left+r.width/2<innerWidth/2?'left':'right',y:clamp((r.top-8)/Math.max(1,innerHeight-r.height-16),0,1)};chrome.storage.local.set({chatContinuePosition:position}).catch(fail);}place();});
    grip.addEventListener('pointercancel',()=>{moving=null;suppressClick=true;place();});
    grip.addEventListener('lostpointercapture',()=>{if(moving){moving=null;suppressClick=true;place();}});
  }
  addEventListener('resize',place);
  function tokenState(){return globalThis.ChatContinueTokens?.state()||{chat:{input:0,output:0},daily:{},day:globalThis.ChatTokenCore?.day()||new Date().toLocaleDateString('en-CA'),coverage:'统计尚未初始化',error:''};}
  function dateRange(days){const date=new Date();$('to-date').value=globalThis.ChatTokenCore?.day(date)||'';date.setDate(date.getDate()-days+1);$('from-date').value=days?(globalThis.ChatTokenCore?.day(date)||''):'';statKey='';}
  function renderStats(){
    const t=tokenState(),total=t.chat.input+t.chat.output,today=t.daily[t.day]||{input:0,output:0},used=today.input+today.output;
    const percent=prefs.capacity?Math.round(total/prefs.capacity*100):null;
    put('today',prefs.show?(t.error?'统计暂不可用':`今日累计 ≈${fmt(used)} Token`):'自动续聊');
    put('today-short',prefs.show?(t.error?'统计暂不可用':`今日 ≈${fmt(used)} Token`):'自动续聊');
    put('today-number',t.error?'—':`≈${fmt(used)}`);
    $('today-number').style.fontSize=fmt(used).length>6?'20px':'25px';
    host.dataset.tokens=String(prefs.show);
    $('capacity').hidden=!prefs.show;$('capacity').style.display=prefs.show?'grid':'none';
    put('capacity-value',t.error?'!':percent==null?'—':(percent>999?'999+':percent)+'%');
    $('capacity').style.setProperty('--ring',Math.min(100,percent||0)+'%');$('capacity').style.setProperty('--ring-color',percent>=85?'#c58b65':percent>=70?'#b7a16f':'var(--accent)');
    $('capacity').title=`对话已观察 ≈${fmt(total)} Token；${prefs.capacity?'参考上限 '+fmt(prefs.capacity):'尚未设置容量上限'}。非实际上下文占用`;
    drawCapacity(percent);
    if($('stats-panel').hidden)return;
    put('chat-total','≈ '+fmt(total)+' Token');put('chat-input','输入 ≈'+fmt(t.chat.input));put('chat-output','回复 ≈'+fmt(t.chat.output));put('coverage',t.coverage||'历史可能不完整');
    put('day-total','≈ '+fmt(used)+' Token');put('day-input','输入 ≈'+fmt(today.input));put('day-output','回复 ≈'+fmt(today.output));put('stats-error',t.error||'');
    const from=$('from-date').value,to=$('to-date').value,key=JSON.stringify([t.daily,from,to]);if(key===statKey)return;statKey=key;
    historyRows=Object.entries(t.daily).filter(([d])=>(!from||d>=from)&&(!to||d<=to)).sort((a,b)=>b[0].localeCompare(a[0]));
    $('history').replaceChildren();let sum=0;
    for(const [day,v] of historyRows){sum+=v.input+v.output;const tr=document.createElement('tr');for(const value of [day,fmt(v.input),fmt(v.output),fmt(v.input+v.output)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}$('history').append(tr);}
    put('range-total',historyRows.length?`所选累计 ≈${fmt(sum)} Token · ${historyRows.length} 个有记录日期`:'暂无新增记录；打开旧聊天不会补算为今日用量');
    const bars=historyRows.slice(0,30).reverse(),max=Math.max(1,...bars.map(([,v])=>v.input+v.output));$('chart').replaceChildren();
    for(const [day,v] of bars){const bar=document.createElement('div');bar.className='bar';bar.style.height=Math.max(2,(v.input+v.output)/max*70)+'px';bar.title=`${day} ≈${fmt(v.input+v.output)} Token`;$('chart').append(bar);}
    put('chart-start',bars[0]?.[0]||'');put('chart-end',bars.at(-1)?.[0]||'');
  }
  let chartSignature='';
  function drawCapacity(percent){
    if(host.dataset.pet!=='true'||!prefs.show||typeof CanvasRenderingContext2D==='undefined')return;
    const horizontal=host.dataset.layout==='platform',w=horizontal?124:host.dataset.layout==='tablet'?75:176,h=horizontal?11:w;
    const ratio=Math.max(1,devicePixelRatio||1),key=[w,h,percent,ratio].join(':');if(key===chartSignature)return;chartSignature=key;
    const canvas=$('capacity-chart');canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
    const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(ratio,ratio);
    const value=Math.max(0,Math.min(1,(percent||0)/100)),line=horizontal?11:w<100?5.5:8;
    ctx.lineWidth=line;ctx.lineCap='round';ctx.strokeStyle='rgba(201,178,235,.20)';
    const r=w/2-line/2-2;
    const track=()=>{ctx.beginPath();if(horizontal){ctx.moveTo(line/2,h/2);ctx.lineTo(w-line/2,h/2);}else ctx.arc(w/2,h/2,r,-Math.PI/2,Math.PI*1.5);ctx.stroke();};track();
    if(value<=0)return;
    const gradient=ctx.createLinearGradient(0,h,w,0);gradient.addColorStop(0,'#aa7bdc');gradient.addColorStop(.55,'#c09af0');gradient.addColorStop(1,'#e5ccff');
    ctx.strokeStyle=gradient;ctx.shadowColor='#c39af5';ctx.shadowBlur=horizontal?2:5;ctx.beginPath();
    if(horizontal){ctx.moveTo(line/2,h/2);ctx.lineTo(line/2+(w-line)*value,h/2);}else ctx.arc(w/2,h/2,r,-Math.PI/2,-Math.PI/2+Math.PI*2*value);
    ctx.stroke();
  }
  function openStats(tab){statTab=tab;$('panel').hidden=true;$('stats-panel').hidden=false;$('current-view').hidden=tab!=='current';$('daily-view').hidden=tab!=='daily';$('tab-current').setAttribute('aria-selected',String(tab==='current'));$('tab-daily').setAttribute('aria-selected',String(tab==='daily'));$('capacity-limit').value=prefs.capacity||'';renderStats();place();}
  $('stats-toggle').onclick=()=>{if(suppressClick){suppressClick=false;return;}if(!$('stats-panel').hidden)closeConsole();else openStats('daily');};
  $('capacity').onclick=()=>openStats('current');$('tab-current').onclick=()=>openStats('current');$('tab-daily').onclick=()=>openStats('daily');
  document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))closeConsole();},true);
  $('reset-today').onclick=async()=>{
    $('reset-today').disabled=true;put('reset-result','');
    try{if(!globalThis.ChatContinueTokens?.resetToday)throw Error('统计尚未就绪，请刷新聊天页');await globalThis.ChatContinueTokens.resetToday();statKey='';renderStats();put('reset-result','当天计数已归零；之后观察到的新增文本继续累计。');}
    catch(e){put('reset-result',e.message||'重置失败');}finally{$('reset-today').disabled=false;}
  };
  $('save-capacity').onclick=async()=>{try{const n=Number($('capacity-limit').value);if(!Number.isInteger(n)||n<0||n>10000000)throw Error('请填写 0～10,000,000 的整数');const next={...prefs,capacity:n};await chrome.storage.local.set({chatContinueTokenPrefs:next});prefs=next;put('capacity-result',n?'已保存参考上限；不是官方额度':'未设置上限，不显示百分比');render();}catch(e){put('capacity-result',e.message);}};
  $('show-tokens').onchange=async()=>{const next={...prefs,show:$('show-tokens').checked};try{await chrome.storage.local.set({chatContinueTokenPrefs:next});prefs=next;render();}catch(e){fail(e);}};
  root.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-days]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));dateRange(Number(b.dataset.days));renderStats();});
  for(const id of ['from-date','to-date'])$(id).onchange=()=>{statKey='';root.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed','false'));renderStats();};
  $('export').onclick=()=>{const csv='\ufeff日期,输入估算Token,回复估算Token,合计估算Token\r\n'+historyRows.map(([d,v])=>`${d},${v.input},${v.output},${v.input+v.output}`).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='ChatContinue-每日文本估算.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);};
  chrome.storage.local.get(['chatContinueConfig','chatContinuePosition','chatContinueTokenPrefs','chatContinueTheme','chatContinuePet','chatContinueLayout']).then(r=>{applyLayout(r.chatContinueLayout);applyTheme(r.chatContinueTheme);applyPet(r.chatContinuePet);const p=r.chatContinuePosition;if(p&&['left','right'].includes(p.edge)&&Number.isFinite(p.y))position={edge:p.edge,y:clamp(p.y,0,1)};const pref=r.chatContinueTokenPrefs;if(pref)prefs={capacity:Number.isInteger(pref.capacity)&&pref.capacity>=0&&pref.capacity<=10000000?pref.capacity:0,show:pref.show!==false};$('show-tokens').checked=prefs.show;saved=C.validate(r.chatContinueConfig||saved);populate();dateRange(7);loaded=true;render();}).catch(e=>{loaded=true;fail(e);});
  setInterval(render,500);render();
})();
