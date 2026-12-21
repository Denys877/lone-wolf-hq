export function createWalletService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.read!=="function")throw Error("invalid_configuration");
 return async function readWallet(proof){
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const w=await store.read(identity);
  if(w===null)return null;
  if(!Number.isSafeInteger(w?.gold)||w.gold<0||!Number.isSafeInteger(w?.crystals)||w.crystals<0)throw Error("invalid_wallet");
  return {gold:w.gold,crystals:w.crystals};
 };
}
