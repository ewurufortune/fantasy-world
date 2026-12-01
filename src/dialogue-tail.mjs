// Convert the speaker's screen fraction into a tail position inside a centered bubble.
export function dialogueTailX(side,outerWidth,bubbleWidth){return Math.max(16,Math.min(bubbleWidth-44,side*outerWidth-(outerWidth-bubbleWidth)/2-14));}
