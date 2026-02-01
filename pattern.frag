#version 330 compatibility

// you can set these 4 uniform variables dynamically or hardwire them:

uniform float	uKa, uKd, uKs;	// coefficients of each type of lighting
uniform float	uShininess;	// specular exponent

// in Project #1, these have to be set dynamically from glman sliders or keytime animations or by keyboard hits:
uniform float	uAd, uBd;
uniform float	uTol;

// interpolated from the vertex shader:
in  vec2  vST;                  // texture coords
in  vec3  vN;                   // normal vector
in  vec3  vL;                   // vector from point to light
in  vec3  vE;                   // vector from point to eye
in  vec3  vMC;			// model coordinates

// for Mac users:
//	Leave out the #version line, or use 120
//	Change the "in" to "varying"


const vec3 OBJECTCOLOR          = vec3( 0.90, 0.30, .03 );           // color to make the object
const vec3 ELLIPSECOLOR         = vec3( 0.0, 0.0, 0.0 );           // color to make the ellipse
const vec3 SPECULARCOLOR        = vec3( 1., 1., 1. );

uniform sampler3D Noise3;
uniform float uNoiseAmp, uNoiseFreq;
uniform bool uUseXYZforNoise;

void
main( )
{
    vec3 myColor = OBJECTCOLOR;
	vec2 st = vST;

	// blend OBJECTCOLOR and ELLIPSECOLOR by using the ellipse equation to decide how close
	// 	this fragment is to the ellipse border:

    int numins = int( st.s / uAd );
	int numint = int( st.t / uBd );

    float Ar = uAd/2.;
    float Br = uBd/2.;

    float uSc = numins * uAd + Ar;
    float uTc = numint * uBd + Br;

    float results_of_ellipse_equation = (st.s - uSc) * (st.s - uSc) / (Ar * Ar) + (st.t - uTc) * (st.t - uTc) / (Br * Br);

	float t = smoothstep( 1.-uTol, 1.+uTol, results_of_ellipse_equation );
        myColor = mix( ELLIPSECOLOR, OBJECTCOLOR, t );

    vec4 nv;
    if(uUseXYZforNoise){
    nv = texture(Noise3, uNoiseFreq * vMC);
    } else {
    nv = texture(Noise3, uNoiseFreq * vec3(vST, 0.));
    }

    float n = nv.r + nv.g + nv.b + nv.a;
    n = n - 2;
    n *= uNoiseAmp;

    float ds = st.s - uSc;
    float dt = st.t - uTc;

    float oldDist = sqrt(ds*ds + dt*dt);
    float newDist = oldDist + n;
    float scale = newDist / oldDist;

    ds *= scale;
    dt *= scale;

    ds /= Ar;
    dt /= Br;

    float de = ds*ds  + dt*dt;

    t = smoothstep(1. -uTol, 1.+uTol, de);

    myColor = mix(ELLIPSECOLOR, OBJECTCOLOR, t);

	// now use myColor in the per-fragment lighting equations:

        vec3 Normal    = normalize(vN); //
        vec3 Light     = normalize(vL); //
        vec3 Eye       = normalize(vE); //

        vec3 ambient = uKa * myColor;

        float dd = max( dot(Normal,Light), 0. );       // only do diffuse if the light can see the point
        vec3 diffuse = uKd * dd * myColor;

        float s = 0.;
        if( dd > 0. )              // only do specular if the light can see the point
        {
                vec3 ref = normalize(  reflect( -Light, Normal )  );
                float cosphi = dot( Eye, ref );
                if( cosphi > 0. )
                        s = pow( max( cosphi, 0. ), uShininess );
        }
        vec3 specular = uKs * s * SPECULARCOLOR.rgb;
        gl_FragColor = vec4( ambient + diffuse + specular,  1. );
}

