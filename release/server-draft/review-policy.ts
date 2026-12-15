export function canReview(actor:{id:number;rank:string;is_active:boolean},target:{id:number;rank:string;is_active:boolean},designated:number|null):boolean {
 if(!actor.is_active||!target.is_active||actor.id===target.id)return false;
 if(actor.rank==="ALPHA")return true;
 return actor.rank==="OFFICER"&&(["ELITA","VÉTÉRAN","RECRUE"].includes(target.rank)||(target.rank==="ALPHA"&&designated===actor.id));
}
