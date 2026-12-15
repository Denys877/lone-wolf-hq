import {Chess} from "npm:chess.js@1.4.0";
export async function chess(db:any,me:any,a:any){
 const ok=(data:any)=>({status:200,data}),err=(error:string,status=400)=>({status,data:{error}});
 const fields="id,white_id,black_id,status,moves,revision,result,updated_at";
 if(a?.type==="ratings"){const q=await db.from("chess_ratings").select("member_id,elo,wins,losses,draws").order("elo",{ascending:false}).limit(100);if(q.error)throw q.error;return ok({ratings:q.data});}
 if(a?.type==="list"){const q=await db.from("chess_games").select(fields).or("white_id.eq."+me.id+",black_id.eq."+me.id).order("updated_at",{ascending:false}).limit(30);if(q.error)throw q.error;return ok({games:q.data});}
 if(a?.type==="invite"){if(!Number.isSafeInteger(a.opponent)||a.opponent===me.id)return err("invalid");const m=await db.from("Members").select("id").eq("id",a.opponent).eq("is_active",true).not("telegram_id","is",null).maybeSingle();if(m.error)throw m.error;if(!m.data)return err("opponent_unavailable");const q=await db.from("chess_games").insert({white_id:me.id,black_id:a.opponent}).select(fields).single();if(q.error)throw q.error;return ok({game:q.data});}
 if(typeof a?.id!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a.id))return err("invalid");
 const q=await db.from("chess_games").select(fields).eq("id",a.id).or("white_id.eq."+me.id+",black_id.eq."+me.id).maybeSingle();if(q.error)throw q.error;if(!q.data)return err("not_found",404);const g=q.data;
 if(a.type==="get")return ok({game:g});if(a.revision!==g.revision)return err("revision_conflict",409);
 const white=g.white_id===me.id;
 let patch:any={revision:g.revision+1,updated_at:new Date().toISOString()};
 if(g.status==="pending"&&((!white&&["accept","decline"].includes(a.type))||(white&&a.type==="cancel")))patch.status={accept:"active",decline:"declined",cancel:"cancelled"}[a.type as string];
 else if(g.status==="active"&&["move","resign"].includes(a.type)){
 const engine=new Chess();for(const m of g.moves)engine.move(m);let result=null;let moves=g.moves;
 if(a.type==="resign")result=white?0:1;
 else{if(engine.turn()!==(white?"w":"b"))return err("not_your_turn");if(!/^[a-h][1-8]$/.test(a.from)||! /^[a-h][1-8]$/.test(a.to)|| (a.promotion!==undefined&&!/^[qrbn]$/.test(a.promotion)))return err("invalid");if(moves.length>=2000)return err("move_limit");try{engine.move({from:a.from,to:a.to,promotion:a.promotion});}catch{return err("illegal_move");}moves=engine.history();if(engine.isCheckmate())result=engine.turn()==="w"?0:1;else if(engine.isDraw())result=.5;}
 if(result!==null){const f=await db.rpc("chess_finish",{p_game:g.id,p_revision:g.revision,p_result:result,p_moves:moves});if(f.error)throw f.error;if(!f.data)return err("revision_conflict",409);const done=await db.from("chess_games").select(fields).eq("id",g.id).single();if(done.error)throw done.error;return ok({game:done.data});}patch.moves=moves;
 }else return err("invalid_action");
 const u=await db.from("chess_games").update(patch).eq("id",g.id).eq("revision",g.revision).select(fields).maybeSingle();if(u.error)throw u.error;if(!u.data)return err("revision_conflict",409);return ok({game:u.data});
}
