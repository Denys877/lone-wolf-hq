// Only the configured HTTPS origin or the fixed alpha function prefix.
export const EDGE_PREFIX="/functions/v1/clan-empire-alpha";
export function apiBase(value){
 const url=new URL(value);
 if(url.protocol!=="https:"||!(value===url.origin||value===url.origin+EDGE_PREFIX)||url.username||url.password)throw Error("invalid_configuration");
 return value;
}
