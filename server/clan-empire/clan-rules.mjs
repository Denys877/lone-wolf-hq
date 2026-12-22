// Proposed alpha rules; no database or existing HQ permissions are modified.
export const CLAN_ROLES=Object.freeze(["leader","officer","member"]);
export function normalizeClanName(value){
 if(typeof value!=="string")throw Error("invalid_clan_name");
 const name=value.normalize("NFKC").trim().replace(/ +/g," ");
 if([...name].length<3||[...name].length>32||!/^\p{L}[\p{L}\p{M}\p{N} _-]*$/u.test(name))throw Error("invalid_clan_name");
 return name;
}
export function canManageClan(role,action,targetRole){
 if(!CLAN_ROLES.includes(role))return false;
 if(action==="invite")return role==="leader"||role==="officer";
 if(action==="remove")return (role==="leader"&&["officer","member"].includes(targetRole))||(role==="officer"&&targetRole==="member");
 if(action==="promote")return role==="leader"&&targetRole==="member";
 if(action==="demote")return role==="leader"&&targetRole==="officer";
 return false;
}
