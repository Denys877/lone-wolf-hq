// Read-only snapshot for shop display; the purchase endpoint remains authoritative.
export async function readShopSnapshot(entry){
 const before=entry.getState();
 if(before.phase!=="ready"||!before.character?.gameId||!entry.hasSession())throw Error("authentication_required");
 const [wallet,inventory]=await Promise.all([entry.wallet.read(),entry.inventory.list()]);
 const after=entry.getState();
 if(after.phase!=="ready"||after.character?.gameId!==before.character.gameId||!entry.hasSession())throw Error("authentication_required");
 const level=after.character.level,gold=wallet.gold,bagCount=inventory.items.filter(i=>!i.equipped).length;
 if(!Number.isSafeInteger(level)||level<1||!Number.isSafeInteger(gold)||gold<0||bagCount>20)throw Error("invalid_response");
 return Object.freeze({level,gold,bagCount});
}
