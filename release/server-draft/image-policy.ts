// Apply to trusted decoder output, never to client-provided metadata.
export function validateDecodedImage(width:number,height:number,frames:number):void {
 if (!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>16000||height>16000||width*height>16000000) throw Error("invalid_image_dimensions");
 if (frames!==1) throw Error("animated_image_not_allowed");
}
