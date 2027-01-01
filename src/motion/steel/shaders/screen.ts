/** One triangle that covers the complete target. */
export const screenVertexShader = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }`;

/** Averages a new picture (a) with the previous ones (b). */
export const averageFragmentShader = `#version 300 es
precision highp float; uniform sampler2D a,b; uniform float k; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=mix(texelFetch(b,p,0),texelFetch(a,p,0),k); }`;

/**
 * Puts the picture of the object in its place on the full canvas. area: left, bottom, width and height in canvas pixels.
 * At full resolution every pixel is copied exactly. Below that (only while something moves) the picture is enlarged smoothly.
 */
export const placeFragmentShader = `#version 300 es
precision highp float; uniform highp sampler2D a; uniform vec4 area; uniform bool exact; out vec4 o;
void main(){ vec2 p=gl_FragCoord.xy-area.xy; o=exact?texelFetch(a,ivec2(p),0):texture(a,p/area.zw); }`;
