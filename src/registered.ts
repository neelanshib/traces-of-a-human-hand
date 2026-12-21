// Registered sampling from cotton-light registration.ts, extended mode.
export const registered=`vec3 referenceAt(vec2 coord){vec4 color; vec2 size=vec2(textureSize(samples,0));
 vec2 cell=clamp(coord*size,vec2(0.),size-.0001);
 vec3 anchor=round(texelFetch(samples,ivec2(cell),0).rgb*255.);
 vec2 origin=anchor.xy;
 vec2 uv=offset+(origin+fract(cell))*cellScale;
 // Differentiate the continuous cloth, never the discontinuous atlas index.
 vec2 gradient=coord*size*vec2(cellScale.x,-cellScale.y);
 vec2 gx=dFdx(gradient),gy=dFdy(gradient);
 color=textureGrad(photo,vec2(uv.x,1.-uv.y),gx,gy);
 // Feather discontinuous samples only. Never cross a dye boundary.
 for(int k=0;k<2;k++){
 vec2 dir=k==0?vec2(1.,0.):vec2(0.,1.);
 float across=dot(fract(cell),dir)-.5;
 float mixAmount=.5*smoothstep(.33,.5,abs(across));
 if(mixAmount<=0.)continue;
 dir*=sign(across);
 vec3 other=round(texelFetch(samples,ivec2(clamp(floor(cell)+dir,vec2(0.),size-1.)),0).rgb*255.);
 if(other.z!=anchor.z||all(equal(origin+dir,other.xy)))continue;
 vec2 adjacent=offset+(other.xy+clamp(fract(cell)-dir,0.025,.975))*cellScale;
 color=mix(color,textureGrad(photo,vec2(adjacent.x,1.-adjacent.y),gx,gy),mixAmount);
 }
 return color.rgb;}
`
