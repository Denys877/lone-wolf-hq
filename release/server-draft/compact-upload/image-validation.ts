// Preliminary validation only. Full decoding and pixel limits are mandatory before storage.
export function validateImageHeader(bytes: Uint8Array, mime: string): void {
 if (bytes.length < 12 || bytes.length > 5242880) throw Error("invalid_size");
 const at = (offset: number, expected: number[]) => expected.every((v,i)=>bytes[offset+i]===v);
 const png = at(0,[137,80,78,71,13,10,26,10]);
 const jpeg = at(0,[255,216,255]);
 const webp = at(0,[82,73,70,70]) && at(8,[87,69,66,80]);
 if (!((mime==="image/png" && png)||(mime==="image/jpeg" && jpeg)||(mime==="image/webp" && webp))) throw Error("invalid_image_signature");
}
