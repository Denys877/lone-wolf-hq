// Offline preparation only. Use a server-owned, independently approved host.
// Does not enable a bot, publish a URL, fetch secrets or contact Telegram.
export function prepareTestLaunch({approvedHost,appUrl,botUsername,telegramIds}={}){
 if(botUsername!=="LoneWolfClanEmpireTestBot")throw Error("wrong_test_bot");
 if(typeof approvedHost!=="string"||approvedHost.length>253||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(approvedHost)||
    /(?:^|\.)(?:localhost|local|supabase\.co)$/.test(approvedHost))throw Error("invalid_alpha_host");
 const origin="https://"+approvedHost;
 if(appUrl!==origin+"/clan-empire-test/")throw Error("invalid_launch_url");
 if(!Array.isArray(telegramIds)||!telegramIds.length||!telegramIds.every(id=>typeof id==="string"&&/^[1-9][0-9]{0,15}$/.test(id)&&Number(id)<=4503599627370495))throw Error("invalid_testers");
 const ids=new Set(telegramIds);
 return Object.freeze({origin,allowSubject:subject=>ids.has(subject),menu:Object.freeze({type:"web_app",text:"CLAN EMPIRE TEST",web_app:Object.freeze({url:appUrl})})});
}
