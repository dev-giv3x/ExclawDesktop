export function gridColorForBackground(background:string,theme:'light'|'dark'){
  const hex=/^#([0-9a-f]{6})$/i.exec(background)
  if(!hex)return theme==='dark'?'rgba(255,255,255,0.16)':'rgba(30,30,46,0.14)'
  const n=parseInt(hex[1],16),r=(n>>16)&255,g=(n>>8)&255,b=n&255
  const luminance=(0.2126*r+0.7152*g+0.0722*b)/255
  return luminance<0.48?'rgba(255,255,255,0.16)':'rgba(30,30,46,0.14)'
}
