/**
 * @module HyperSphere
 * @description Base class for n dimensional [hypersphere]{@link https://en.wikipedia.org/wiki/N-sphere}.
 *
 * @author [Andrej Hristoliubov]{@link https://github.com/anhr}
 *
 * @copyright 2011 Data Arts Team, Google Creative Lab
 *
 * @license under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
*/


import ND from '../nD/nD.js';
//Эти строки не позволяют выполнить команду npm run build
//import ND from '../nD/build/nD.module.js';
//import ND from '../nD/build/nD.module.min.js';
//import ND from 'https://raw.githack.com/anhr/commonNodeJS/master/nD/nD.js';
//import ND from 'https://raw.githack.com/anhr/commonNodeJS/master/nD/build/nD.module.js';
//import ND from 'https://raw.githack.com/anhr/commonNodeJS/master/nD/build/nD.module.min.js';

//если использовать эту строку, появится ошибка:
//Error: Illegal reassignment to import 'ND'
//При выполнении npm run build
//if (ND.default) ND = ND.default;

//Когда хочу вывести на холст точки вместо ребер то использую MyPoints вместо ND
//При этом ребра не создаются что дает экономию времени
import MyPoints from '../myPoints/myPoints.js';
import ColorPicker from '../colorpicker/colorpicker.js';

//Получаю ошибку
//myThree: duplicate myThree. Please use one instance of the myThree class.
//если на веб странце импортировать import MyThree from '../../../commonNodeJS/master/myThree/build/myThree.module.js';
//import MyThree from '../myThree/myThree.js';
import three from '../three.js'

import ProgressBar from '../ProgressBar/ProgressBar.js'
import PositionController from '../PositionController.js';
import MyObject from '../myObject.js'
import anglesRange from './anglesRange.js'
import Position from './position.js'

const sHyperSphere = 'HyperSphere', sOverride = sHyperSphere + ': Please override the %s method in your child class.',
	π = Math.PI, pi = Math.PI;

/**
 * Base class for n dimensional [hypersphere]{@link https://en.wikipedia.org/wiki/N-sphere}. Extends <a href="../../jsdoc/MyObject/module-myObject-MyObject.html" target="_blank">MyObject</a>.
 * @class
 * @extends MyObject
 */
class HyperSphere extends MyObject {

	/**
	 * Base class for n dimensional [hypersphere]{@link https://en.wikipedia.org/wiki/N-sphere}.
	 * @param {Options} options See <a href="../../../master/jsdoc/Options/Options.html" target="_blank">Options</a>.
	 * @param {object} classSettings <b>HyperSphere</b> class settings.
	 * @param {object} [classSettings.compute={}] Methods for compute vertices
	 * @param {boolean} [classSettings.compute.isUseCPU=false]
	 * <pre>
	 * true - Uses CPU for compute.
	 * false - Uses GPU for compute.
	 * Currently have effect for <a href="https://raw.githack.com/anhr/universe/main/jsdoc/module-HypersphericalUniverse-HypersphericalUniverse.html" target="_blank">Hypersphere Universe</a> only. Uses CPU for all other cases.
	 * </pre>
	 * @param {object} [classSettings.compute.config={}]
	 * <pre>
	 * A configuration of an iterative process in which is resolving the [Thomson Problem]{@link https://github.com/anhr/commonNodeJS/blob/master/HyperSphere/docs/ThomsonProblem.md},
	 * at each step, all vertices gradually move toward a position in which the vertices are at the maximum distance from each other.
	 * See my prompts in [deepseek]{@link https://chat.deepseek.com/share/rrsnfgrld19o8jwxzv} or [gemini]{@link https://gemini.google.com/app/9b3e6992edd358a4} for details.
	 * <a href="../../../../universe/main/hyperSphere/Examples/averageUniverseGPU.html" target="_blank">Simple example of the iteration</a>.
	 * </pre>
	 * @param {number} [classSettings.compute.config.RANDOM_POINTS=1] 
	 * <pre>
	 * After сomputing a vertice's position, a random deviation is added to the vertice's position.
	 * If a vertice's position to calculate multiple times, a cloud of random deviations will form around the true vertice position.
	 * Select one:
	 * 0 - A random position is not calculated. Instead, PSEUDO_RANDOM is returned. PSEUDO_RANDOM see below.
	 *	Use this option for debugging. Algoritm will returns same vertice position for every running.
	 * 1 - A random deviation is added to the vertice's position.
	 *	The JavaScript random() function is used to generate a random deviation when calculating on the CPU.
	 *	On the GPU, hashing is used to generate a random number. A Permuted Congruential Generator (PCG) is used.

	 * Random value have range from 0 to 1.
	 * Random deviation is null if random value is 0.
	 * Vertice position moves to oppozite position of the hypersphere if random value is 1.
	 * </pre>
	 * @param {float} [classSettings.compute.config.PSEUDO_RANDOM=0.5] Have effect only if RANDOM_POINTS = 0. Available range from 0 to 1.
	 * @param {float} [classSettings.compute.config.ETA_0=0.01]
	 * <pre>
	* ETA (Estimated Time Advance / Step Ratio) — a normalized, dimensionless
	* time-integration step coefficient (Learning Rate). 
	*
	* PHYSICAL SIGNIFICANCE AND VISCOSITY:
	* The model describes the motion of charges in a high-friction regime (Overdamped Dynamics /
	* Aristotelian mechanics: v = μ * F), where inertia is negligible. 
	*
	* ETA_0 is inversely proportional to the medium's viscosity γ (ETA_0 ~ 1/γ):
	* - Lower ETA_0 -> higher medium viscosity (slow but very stable motion). 
	* - Higher ETA_0 -> lower medium viscosity (rapid descent, but with a risk of oscillations). 
	*
	* RANGES AND ENERGY:
	* - Valid range for ETA_0: (0.0, 0.05] (for the Euler method).
	*   • ETA_0 -> 0 : The medium is infinitely viscous; motion comes to a halt.
	*   • ETA_0 > 0.05 : Friction is insufficient; numerical oscillations
	*                    and instability (divergence) occur.
	* - Energy loss: In this numerical model, ALL Coulomb repulsion
	*   potential energy is fully dissipated (converted into "heat" / viscous friction).
	* - Numerical lag ("no heat"): Energy does not dissipate only when ETA_0 = 0,
	*   but in that case, the system is static. If one attempts to add inertia (m * a = F - γ*v)
	*   without viscous damping, the points will oscillate indefinitely around
	*   the energy minimum, like a spring-mass system.
	*
	* SCALING BASED ON RADIUS (S^3):
	* To maintain the characteristic relative displacement when R changes:
	* F ~ 1/R^2 (forces increase as the radius decreases)
	* ETA(R) = ETA_0 * R^3
	 * </pre>
	 * @param {float} [classSettings.compute.config.BETA=0.85]
	 * <pre>
	 * Momentum retention coefficient (inertia decay). 
	 * Determines the fraction of velocity from the previous step retained in the current one. 
	 *
	 * Minimum value: 0.0
	 * - No inertia (classic gradient descent). 
	 * Maximum value: < 1.0 (typically up to 0.99)
	 * - The closer to 1.0, the stronger the inertia and the "heavier" the points. 
	 * - BETA = 0.85–0.90: moderately strong inertia; accelerates traversal of plateaus and helps overcome local minima. 
	 * - BETA >= 0.99: excessive inertia; points begin to oscillate indefinitely and take a long time to "build up momentum."
	* </pre>
	 * @param {float} [classSettings.compute.config.SIGMA=0]
	 * <pre>
	 * Width of the uncertainty cloud of each vertex, in units of the hypersphere radius R (dimensionless, SIGMA = sigma / R).
	 * Each "measurement" of a vertex position returns the stored position plus an independent, isotropic, bounded
	 * random offset of magnitude up to SIGMA * R. This noise regularizes the 1/r^2 Coulomb singularity of the
	 * Thomson problem naturally: even if two vertices have exactly equal stored coordinates, their noisy samples
	 * differ, so the repulsive force remains finite and the pair separates. At distances much larger than
	 * SIGMA * R the noise becomes negligible and the model reduces to the ideal (deterministic) Thomson problem.
	 *
	 * Allowed range and behavior:
	 *   SIGMA = 0                  Ideal deterministic model. Noise is disabled. Exact coincidences (d = 0) are
	 *                              detected and the pair is skipped, because the repulsive force is undefined there.
	 *   0 < SIGMA < 1e-7           Below the resolution of Float32Array storage (~1.2e-7 * R). The noise is not
	 *                              representable; behavior is effectively identical to SIGMA = 0. Use Float64Array
	 *                              to study such small values.
	 *   1e-7 <= SIGMA <= 1e-2      "Almost ideal" regime: the singularity is resolved, trajectories are close to the
	 *                              ideal ones, and antipodal (N = 2) or Thomson (N > 2) configurations are reached
	 *                              essentially deterministically. Recommended for stable convergence.
	 *   1e-2 < SIGMA <= 1e-1       Visible noise regime: trajectories "jitter", the stationary state is a distribution
	 *                              around the ideal configuration with spread ~ SIGMA * R. Useful for studying the
	 *                              transition from a "smeared" point to an ideal point.
	 *   1e-1 < SIGMA <= 1           Noise comparable to the inter-vertex distance. Antipodal / Thomson configurations
	 *                              are not reached as deterministic states; the system converges to a Boltzmann-like
	 *                              distribution instead of the energy minimum.
	 *   SIGMA > 1                  Physically meaningless: the uncertainty cloud exceeds the hypersphere radius.
	 * </pre>
	* @param { float } [classSettings.compute.config.p = 0]
	 * <pre>
	 * Hyperbola parametr. See [RandomVertice.calculateHyperbola]{@link https://raw.githack.com/anhr/commonNodeJS/master/HyperSphere/RandomVertice/jsdoc/module-RandomVertice-RandomVertice.html#.calculateHyperbola}.
	 * At each iteration step, a random offset is added after the vertex position is calculated.
	 * This random offset makes the vertex positions unpredictable with each new iteration.
	 * In other words, a certain noise is added to the vertex positions.
	 * The distribution of this noise in the hypersphere space forms a probability cloud of the vertex
	 * position around the calculated position.
	 * The larger p, the denser this cloud is around the calculated point position.
	 * 0 - Direct line: y = x (from (0,0) to (π,π)).
	 *     The density of the probability cloud is minimal.
	 *     Therefore, the probability of the vertice position deviating from the calculated position is maximized.
	 * 1 - Two segments: vertical and horizontal.
	 *     The probability cloud collapses to a single point and is equal to the calculated vertice position.
	 *     No noise is added in this case.
	 * 0 < <b>p</b> < 1 Hyperbola. See how the <a href="../Examples/hyperbola.html" target="_blank">hyperbola's shape curve</a> depends on <b>p<b>.
	 * </pre>
	 * @param {boolean} [classSettings.compute.config.LOG] true - log to console all calculated vertices. WARNING! This configuration significantly increases iteration time! Use for debugging only.
	 * @param {function} classSettings.distanceOfVertices Function, that was imported from:
	 * <pre>
	 *	For Circle:
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/middleVerticesCircle.js" target="_blank">middleVerticesCircle.js</a> Moves vertices to the middle position of the opposite vertices of the vertice edges for circle.
	 *		or
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/averageVerticesCircle.js" target="_blank">averageVerticesCircle.js</a> An iterative process in which, at each step, all vertices gradually move toward a position
	 *			in which the vertices are at the maximum distance from each other.
	 *	For Sphere:
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/middleVerticesSphere.js" target="_blank">middleVerticesSphere.js</a> Moves vertices to the middle position of the opposite vertices of the vertice edges for sphere.
	 *		or
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/averageVerticesSphere.js" target="_blank">averageVerticesSphere.js</a> An iterative process in which, at each step, all vertices gradually move toward a position
	 *			in which the vertices are at the maximum distance from each other.
	 *	For HyperSphere:
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/middleVerticesHSphere.js" target="_blank">middleVerticesHSphere.js</a> Moves vertices to the middle position of the opposite vertices of the vertice edges for hupersphere.
	 *		or
	 *		<a href="../../../master/HyperSphere/distanceOfVertices/averageVerticesHSphere.js" target="_blank">averageVerticesHSphere.js</a> An iterative process in which, at each step, all vertices gradually move toward a position
	 *			in which the vertices are at the maximum distance from each other.
	 * </pre>
	 * @param {object} [classSettings.intersection] HyperSphere intersection.
	 * <pre>
	 *	For Circle intersector is line.
	 *	For Sphere intersector is plane.
	 *	For HyperSphere intersector is sphere.
	 * </pre>
	 * @param {float} [classSettings.intersection.position=0.0] Position of the intersector.
	 * <pre>
	 *	For Circle <b>position</b> is Y coordinate of the intersection line.
	 *	For Sphere <b>position</b> is Z coordinate of the intersection plane.
	 *	For HyperSphere <b>position</b> is radius of the intersection sphere.
	 * </pre>
	 * @param {number|string} [classSettings.intersection.color=0x0000FF] Color of the intersector. Example: 'red'.
	 * @param {object} [classSettings.projectParams] Parameters of project the hypersphere onto the canvas.
	 * @param {THREE.Scene} classSettings.projectParams.scene [THREE.Scene]{@link https://threejs.org/docs/index.html?q=sce#api/en/scenes/Scene}
	 * @param {object} [classSettings.projectParams.params={}] The following parameters are available
	 * @param {object} [classSettings.projectParams.params.center={x: 0.0, y: 0.0, z: 0.0}] center of the hypersphere
	 * @param {float} [classSettings.projectParams.params.center.x=0.0] X axis of the center
	 * @param {float} [classSettings.projectParams.params.center.y=0.0] Y axis of the center
	 * @param {float} [classSettings.projectParams.params.center.z=0.0] Z axis of the center
	 * @param {float} [classSettings.r=1.0] HyperSphere radius.
	 * @param {boolean|object} [classSettings.edges={}] HyperSphere edges
	 * <pre>
	 *	false - Doesn't create edges to reduce the creation time of the hypersphere
	 * </pre>
	 * @param {boolean} [classSettings.edges.project=true] false - Doesn't project edges onto canvas
	 * @param {enum} [classSettings.edges.creationMethod=edgesCreationMethod.Random] method for creating edges. See <a href="./module-HyperSphere-HyperSphere.html#.edgesCreationMethod" target="_blank">edgesCreationMethod</a>
	 * @param {boolean} [classSettings.randomArc=false] true - creates a random arc between two vertice.
	 * @param {Function} [classSettings.onSelectScene] Callback function that called after <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> time was changed.
	 * <pre>
	 * parameter <b>hyperSphere</b> <a href="../../HyperSphere/jsdoc/" target="_blank">HyperSphere</a> object.
	 * parameter <b>timeId</b> <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> index.
	 * parameter <b>t</b> current time.
	 * Also see <a href="../../player/jsdoc/module-Player.html#~onSelectScene" target="_blank">onSelectScene</a> type definition.
	 * </pre>
	 * @param {Function} [classSettings.onAddControllers] Сallback function that is called when the user has selected a hypersphere. You can add new controllers to the 'Advansed' folder.
	 * <pre>
	 * parameter <b>fAdvansed</b> 'Advansed' folder.
	 * </pre>
	 * @param {object} [classSettings.settings] The following settings are available
	 * @param {object} [classSettings.settings.object] HyperSphere object.
	 * @param {String} [classSettings.settings.object.name='Circle'| 'Sphere'| 'Hypersphere'] name of hypersphere.
	 * @param {String|number} [classSettings.settings.object.color='lime'] color of edges or vertices.
	 * <pre>
	 * String - color name. See list of available color names in the <b>_colorKeywords</b> object in the [Color.js]{@link https://github.com/mrdoob/three.js/blob/dev/src/math/Color.js} file.
	 * number - color [Hex triplet]{@link https://en.wikipedia.org/wiki/Web_colors#Hex_triplet}. Example: 0x0000ff - blue color.
	 * Default color is lime for <a href="./module-Circle-Circle.html" target="_blank">Circle</a> and <a href="./module-Sphere-Sphere.html" target="_blank">Sphere</a>.
	 * Default color of vertice of the <a href="./module-HyperSphere3D-HyperSphere3D.html" target="_blank">Hypersphere3D</a> is depends from the altitude angle of the vertice according the <a href="../../myThree/jsdoc/module-MyThree-MyThree.html" target="_blank">options.palette</a> parameter.
	 * See <b>classSettings.settings.object.geometry.angles</b> for details. For example if <b>options.palette</b> is <b>MyThree.ColorPicker.paletteIndexes.BGYW</b>, then:
	 * <table>
		 <tr><td>Vertice Altitude</td><td>Vertice Color</td></tr>
		 <tr><td>0</td><td>white</td></tr>
		 <tr><td>π / 2</td><td>lime</td></tr>
		 <tr><td>π</td><td>blue</td></tr>
		</table>
	 * <b>MyThree.ColorPicker.paletteIndexes.BGYW</b> palette parameter is default.
	 * Note: You can define color of the each vertice separately in the <b>classSettings.settings.object.geometry.colors</b> parameter.
	 * <pre>
	 * @param {object} [classSettings.settings.object.geometry] HyperSphere geometry.
	 * @param {string} [classSettings.settings.object.geometry.positionsFileName] Name of the file with Cartesian coordinates of vertices.
	 * <pre>
	 * For creating of the file from current vertices please define <b>positionsFileName</b>
	 * and open the "Settings/Hypersphere/Save" in the right top corner of the canvas for it.
	 * NOTE: If <b>positionsFileName</b> is provided and exists, the <b>angles</b> and <b>positions</b> parameters are ignored.
	 * </pre>
	 * @param {array} [classSettings.settings.object.geometry.positions] Cartesian coordinates of vertices.
	 * <pre>
	 * Each item is a sequence of <b>x, y, z, w</b> coordinates for each vertice.
	 * Each vertice must lie on a hypersphere with a given radius for timeId = 0.
	 * NOTE: <b>w</b> coordinate exists for hypersphere only.
	 * NOTE: Have effect if <b>positionsFileName</b> is not defined.
	 * NOTE: If <b>positions</b> is exists, the <b>angles</b> parameters are ignored.
	 * </pre>
	 * @param {array|object} [classSettings.settings.object.geometry.angles] n-dimensional hypersphere vertice angles.
	 * <pre>
	 * array - array of vertex angles.
	 *	Every item of array is n-dimensional array of vertex angles.
	 *	
	 *	All the vertices of the <b><a href="module-Circle.html" target="_blank">Circle</a></b> form a circle.
	 *	For <b><a href="module-Circle.html" target="_blank">Circle</a></b> every vertice is array of one angle.
	 *		Vertex angle is the longitude of the circle of the hypersphere in the range from <b>- π</b> to <b>π</b>.
	 *		Vertex angle is angle of rotation around of <b>Z</b> axis in 3D space.
	 *		Angle is begin from <b>X = 0, Y = 1</b>.
	 *		Every vertex is <b>[
				Math.cos(θ),//x
				Math.sin(θ)//y
			]</b> array. <b>θ</b> is vertex angle.
	 *		Example of Circle with three vertices is triangle:
	 *		<b>classSettings.settings.object.geometry.angles: angles: [
	 *			[],                 //vertice[0] = [0                   ,1]
	 *			[Math.PI * 2 / 3],  //vertice[1] = [0.8660254037844387	,-0.4999999999999998]
	 *			[- Math.PI * 2 / 3] //vertice[2] = [-0.8660254037844387	,-0.4999999999999998]
	 *		]</b>,
	 *		
	 *	All the vertices of the <b><a href="module-Sphere.html" target="_blank">Sphere</a></b> form a sphere.
	 *	For <b><a href="module-Sphere.html" target="_blank">Sphere</a></b> every vertice is array of two angles.
	 *		The first vertex angle is the latitude of the sphere of the hypersphere in the range from <b>- π / 2</b> to <b>π / 2</b>.
	 *		Zero latitude is located at the equator.
	 *		
	 *		The second vertex angle is the longitude of the sphere of the hypersphere in the range from <b>- π</b> to <b>π</b>.
	 *		The second vertex angle is angle of rotation of the cross section around of <b>Y</b> axis.
	 *		
	 *		Example of Sphere with 4 vertices is pyramid:
	 *		<b>classSettings.settings.object.geometry.angles: [
	 *		
	 *			[ Math.PI / 2,  0                  ],//vertice[0] = [ 0                 , 1  , 0   ]
	 *			[-Math.PI / 6,  Math.PI * 2 * 0 / 3],//vertice[1] = [-0.8660254037844387,-0.5, 0   ]
	 *			[-Math.PI / 6,  Math.PI * 2 * 1 / 3],//vertice[2] = [ 0.4330127018922192,-0.5,-0.75]
	 *			[-Math.PI / 6, -Math.PI * 2 * 1 / 3,//vertice[3] = [ 0.4330127018922195,-0.5, 0.75]
	 *			
	 *		]</b>,
	 *		
	 *	All the vertices of the <a href="module-HyperSphere3D.html" target="_blank">HyperSphere3D</a></b> form a [hypersphere]{@link https://en.wikipedia.org/wiki/N-sphere}.
	 *	For <b><a href="module-HyperSphere3D.html" target="_blank">HyperSphere3D</a></b> every vertice is array of three angles.
	 *		The first vertex angle is the altitude of the hypersphere of the hypersphere in the range from <b>0</b> to <b>π / 2</b>.
	 *		Zero altitude is located at the center of the hypersphere.
	 *		
	 *		The second vertex angle is the latitude of the hypersphere of the hypersphere in the range from <b>- π / 2</b> to <b>π / 2</b>.
	 *		Zero latitude is located at the equator.
	 *		
	 *		The third vertex angle is the longitude of the hypersphere of the hypersphere in the range from <b>- π</b> to <b>π</b>.
	 *		The third vertex angle is angle of rotation of the cross section around of <b>Y</b> axis.
	 *		
	 *		Example of HyperSphere with 5 vertices is [pentahedroid]{@link https://en.wikipedia.org/wiki/5-cell}:
	 *		<b>classSettings.settings.object.geometry.angles: [
	 *			[],
	 *			[Math.PI / 2, Math.PI / 2],
	 *			[
	 *				  Math.PI / 2,//Altitude
	 *				- Math.PI / 6,//Latitude
	 *				  Math.PI * 0,//Longitude
	 *			],
	 *			[Math.PI / 2, - Math.PI / 6,   Math.PI * 2 * 1 / 3],
	 *			[Math.PI / 2, - Math.PI / 6, - Math.PI * 2 * 1 / 3],
			]</b>,
	 * object - see below:
	 * NOTE: Have effect if <b>positions</b> and <b>positionsFileName</b> is not defined.
	 * </pre>
	 * @param {number} [classSettings.settings.object.geometry.angles.count=3|4|5] Count of vertices with random position.
	 * <pre>
	 * Default values:
	 *	3 for <b><a href="module-Circle.html" target="_blank">Circle</a></b> - triangle.
	 *	4 for <b><a href="module-Sphere.html" target="_blank">Sphere</a></b> - pyramid.
	 *	5 for <b><a href="module-HyperSphere3D.html" target="_blank">HyperSphere3D</a></b> - [pentahedroid]{@link https://en.wikipedia.org/wiki/5-cell}.
	 * </pre>
	 * @param {object} [classSettings.settings.object.geometry.params] You can use <b>params</b> instead <b>classSettings.settings.object.geometry.angles</b>. Following angles will be added:
	 * @param {array} [classSettings.settings.object.geometry.params.vertice] Will be added to <b>classSettings.settings.object.geometry.angles[0]</b>
	 * @param {array} [classSettings.settings.object.geometry.params.oppositeVertice] Will be added to <b>classSettings.settings.object.geometry.angles[1]</b>
	 * @param {array} [classSettings.settings.object.geometry.times] array of vertices angles for different player <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> times. See <b>angles</b> above.
	 * <pre>
	 * See <a href="../../player/jsdoc/module-Player.html#~onSelectScene" target="_blank">Player.onSelectScene</a> for details.
	 * Every item of the array is array of vertices angles for current <b>Player</b> time.
	 * <b>times</b> have priority before <b>angles</b>.
	 * </pre>
	 * @param {array} [classSettings.settings.object.geometry.colors] array of colors of vertices.
	 * <pre>
 	 * Color of the each vertice is group of three (RGB) items of the colors array in range from 0 to 1. See [THREE.Color]{@link https://threejs.org/docs/?q=Color#api/en/math/Color} for details.
	 * Example:
	 * [
	 * 	1, 0, 0,//First vertice is red.
	 * 	0, 1, 0,//Second vertice green.
	 * 	0, 0, 1,//Third vertice blue.
	 * ]
	 * </pre>
	 * Note: Color of vertice is defined in the <b>classSettings.settings.object.color</b> parameter if it not exists in the colors array.
	 * @param {array} [classSettings.settings.object.geometry.opacity] array of opacities of each vertice. Each item of array is float value in the range of 0.0 - 1.0 indicating how transparent the material is. A value of 0.0 indicates fully transparent, 1.0 is fully opaque.
	 * @param {object} [classSettings.settings.object.geometry.indices] Array of <b>indices</b> of edges of hypersphere.
	 * @param {array|object} [classSettings.settings.object.geometry.indices.edges] HyperSphere edges.
	 * <pre>
	 * array - array of edges.
	 *	Every edge is array of indices of vertices from
	 *	<b>classSettings.settings.object.geometry.position</b>
	 *	Example: <b>[[0,1], [1,2], [2,0]],//triangle</b>
	 * object - see below:
	 * </pre>
	 * @param {number} [classSettings.settings.object.geometry.indices.edges.count=3] edges count.
	 * @param {boolean|object} [classSettings.debug=false] Debug mode.
	 * <pre>
	 *	true - Diagnoses your code and display detected errors to console.
	 *	object - Diagnoses your code and display detected errors to console.
	 * </pre>
	 * @param {boolean|Array} [classSettings.debug.probabilityDensity=[]] Probability density of distribution of vertices over the surface of the hypersphere.
	 * <pre>
	 *	false - do not calculate probability density.
	 *	[] - calculate probability density.
	 * </pre>
	 * @param {boolean} [classSettings.debug.testVertice=true]
	 * <pre>
	 * Test of converting of the vertice coordinates from Cartesian Coordinates to Polar Coordinates
	 * and Polar Coordinates to Cartesian Coordinates
	 * and display detected errors to console.
	 * </pre>
	 * @param {boolean} [classSettings.debug.middleVertice=true] Middle vertice log.
	 * @param {boolean} [classSettings.debug.log=true] Vertices and edges log.
	 * @param {boolean} [classSettings.debug.edges=true] Edges log. Have effect if <b>log = true</b> only
	 * @param {Function} [classSettings.debug.random] Replacing random vertices with strictly defined vertices. For example: <b>() => { return 0.5 }</b>.
	 * @param {Function} [classSettings.continue] Callback function that called after hypersphere edges was created.
	 * @param {boolean} [classSettings.boRemove] false - do not delete the previous hypersphere while projecting a new hypersphere on scene.
	 * @param {boolean} [classSettings.boGui] false - do not include hypersphere GUI.
	 * @param {object} [classSettings.overriddenProperties] Overridden properties. The following properties can be override:
	 * @param {Function} [classSettings.overriddenProperties.oppositeVertice] Returns the opposite vertice.
	 * <pre>
	 * parameter <b>oppositeAngleId</b>. Opposite vertice identifier.
	 * parameter <b>timeId</b>. <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> index is current time identifier.
	 * </pre>
	 * @param {Array} [classSettings.overriddenProperties.position] Returns an array of vertice positions.
	 * @param {Array} [classSettings.overriddenProperties.position0] Returns an array of vertice positions for the <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a>'s start time.
	 * See <b>settings.options.playerOptions.min</b> of the <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a>.
	 * @param {Function} [classSettings.overriddenProperties.updateVertices] Update vertices.
	 * <pre>
	 * parameter <b>vertices</b>. Array of new vertices angles.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.vertices] Returns an empty array of vertices.
	 * @param {Function} [classSettings.overriddenProperties.r] Returns a hypersphere radius.
	 * <pre>
	 * parameter <b>timeId</b>. <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> index is time identifier.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.pushMiddleVertice] pushes a middle vertice into time angles array.
	 * <pre>
	 * parameter <b>timeId</b>. <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> index is time identifier.
	 * parameter <b>middleVertice</b>. Array of the middle vertice angles to push.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.angles] Returns a vertice angles array.
	 * <pre>
	 * parameter <b>anglesId</b>. Vertice identifier.
	 * parameter <b>timeId</b>. <a href="../../player/jsdoc/module-Player-Player.html" target="_blank">Player</a> index is time identifier.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.verticeAngles] Returns a vertice angles.
	 * <pre>
	 * parameter <b>anglesCur</b>. Array of the vertice angles.
	 * parameter <b>verticeId</b>. Vertice index.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.verticeText] Returns a vertice text if user is move mouse over vertice.
	 * <pre>
	 * parameter <b>intersection</b>.
	 * parameter <b>text</b>. Callback function, what returns a vertice text.
	 * </pre>
	 * @param {Function} [classSettings.overriddenProperties.text] Returns a part of the vertice text.
	 **/
	constructor(options, classSettings = {}) {

		if (classSettings.randomMiddleVertice === undefined) classSettings.randomMiddleVertice = true;
		if (!classSettings.onSelectScene) classSettings.onSelectScene = (hyperSphere, timeId, t) => { if (this.distanceOfVertices) return this.distanceOfVertices(timeId, t); }
		//for playing in http://localhost/anhr/commonNodeJS/master/HyperSphere/Examples/hyperSphere.html

		//Eсли options.onSelectScene уже существует, значит на холсте уже есть гиперсфера. Это бывает, когда создается случайная дуга HyperSphere classSettings.randomArc = true
		//Тогда если переопределить options.onSelectScene, то при выполнении шага проигрывателя options.onSelectScene будет вызываться для случайной дуги а не для гиперсферы вселенной.
		if (!options.onSelectScene) options.onSelectScene = (index, t) => {

			if (classSettings.onSelectScene) return classSettings.onSelectScene(this, index, t);
			else if (this.distanceOfVertices) return hyperSphere.distanceOfVertices(index, t);
			return true;//Сдедующий шаг проигрывателя выполняется только после посторения всех вершин без временной задержки
		
		}
		classSettings.settings = classSettings.settings || {};
		if (classSettings.debug) classSettings.settings.debug = classSettings.debug;
		classSettings.settings.options = options;
		if (classSettings.settings.guiPoints) classSettings.settings.guiPoints.setIntersectionProperties = (intersection) => {
			
			intersection.nearestEdgeVerticeId = intersection.index;//если не задать это значение, то index будет интерпретироваться как индекс ребра и программа в ребре будет искать индекс вершины, ближайшей к point
			//Для проверки открыть http://localhost/anhr/universe/main/hyperSphere/Examples/
			//Сделать один шаг проигрывателя →
			//С помошю gui выбрать вершину
			//Выбрать "Средняя" для вычисления среднего зачения этой вершины исходя из положения противоположных вершин: opposite vertices
							
		};
		super( classSettings.settings );
		Object.defineProperty(classSettings.settings.bufferGeometry.userData, 'positionBlockLength', {

			get: () => { return classSettings.settings.object.geometry.angles.length; },

		});
		const _this = this, THREE = three.THREE;
		if (classSettings.debug === undefined) classSettings.debug = true;
		if (classSettings.debug === true) classSettings.debug = {};
		if (classSettings.debug) {

			classSettings.debug.timestamp = window.performance.now();
			classSettings.debug.logTimestamp = (text = '', timestamp) =>
				console.log('time: ' + text + ((window.performance.now() - (timestamp ? timestamp : classSettings.debug.timestamp)) / 1000) + ' sec.');
			if (classSettings.debug.testVertice != false) classSettings.debug.testVertice = true;
			if (classSettings.debug.middleVertice != false) classSettings.debug.middleVertice = true;

		}
		if (classSettings.projectParams.scene)
			classSettings.projectParams.scene.userData = new Proxy(classSettings.projectParams.scene.userData, {
	
				set: (userData, name, value) => {
	
					switch (name) {
	
						case 't':
							classSettings.settings.bufferGeometry.userData.timeId = userData.index;
							break;
							
					}
					userData[name] = value;
					return true;
	
				}
				
			});
		
		this.classSettings = classSettings;

		const middleVerticeColor = 'blue';
		this.middleVerticeColor = middleVerticeColor;

		let edgesOld;
		if (classSettings.edges != false) {//Если в настройках запрещены ребра, то не брать настройки ребер из cookie
			
			classSettings.edges = classSettings.edges || {};
			if ((classSettings.edges != false) && (classSettings.edges.project === undefined)) classSettings.edges.project = true;

		}
		
		if (classSettings.r === undefined) classSettings.r = 1;
		//Нельзя менять радиус гиперсферы
		Object.defineProperty( classSettings, "r", { writable: false, });//classSettings.r freeze. https://stackoverflow.com/a/10843598/5175935

		classSettings.rRange = classSettings.rRange || {};
		if (classSettings.rRange.min === undefined) classSettings.rRange.min = -1;
		if (classSettings.rRange.max === undefined) classSettings.rRange.max = 1;
		classSettings.settings = classSettings.settings || {};
		const settings = classSettings.settings;
		settings.object = settings.object || {};
		settings.object.name = settings.object.name || this.name(options.getLanguageCode);

		//не получается сменить имя оси
		//if (options.scales.w.name === 'w') options.scales.w.name = 't';

		settings.object.geometry = settings.object.geometry || {};
		const geometry = settings.object.geometry;

		//for debug
		//для 2D гиперсферы это плотность вероятности распределения вершин по поверхности сферы в зависимости от третьей координаты вершины z = vertice.[2]
		//Плотности разбил на несколько диапазонов в зависимости от третьей координаты вершины z = vertice.[2]
		//Разбил сферу на sc = 5 сегментов от 0 до 4.
		//Границы сегментов вычисляю по фомулам:
		//Высота сегмента hs = d / sc = 2 / 5 = 0.4
		//Нижняя граница сегмента hb = hs * i - r
		//Верхняя граница сегмента ht = hs * (i + 1) - r
		//где r = 1 - радиус сферы, d = 2 * r = 2 - диаметр сферы, i - индекс сегмента
		if (classSettings.debug && (classSettings.debug.probabilityDensity != false)) classSettings.debug.probabilityDensity = [];
		const probabilityDensity = classSettings.debug.probabilityDensity;
		if (probabilityDensity) {

			for (let i = 0; i < 5; i++) probabilityDensity.push({ count: 0, });
			probabilityDensity.options = { d: classSettings.r * 2, };
			probabilityDensity.options.sc = probabilityDensity.length;//Количество сегментов
			probabilityDensity.options.hs = probabilityDensity.options.d / probabilityDensity.options.sc;//Высота сегмента
			let sectorsValue = 0;
			probabilityDensity.forEach((sector, i) => {

				sector.hb = probabilityDensity.options.hs * i - classSettings.r;//Нижняя граница сегмента
				sector.ht = probabilityDensity.options.hs * (i + 1) - classSettings.r;//Верхняя граница сегмента
				sectorsValue += _this.probabilityDensity.sectorValue(probabilityDensity, i);

			});
			let unverseValue = this.probabilityDensity.unverseValue;
			if (unverseValue === undefined) {

				unverseValue = π;
				const r = classSettings.r;
				for (let i = 0; i < (_this.dimension - 1); i++) unverseValue *= 2 * r;

			}
			if (unverseValue != sectorsValue) console.error(sHyperSphere + ': Unverse value = ' + unverseValue + '. Sectors value = ' + sectorsValue);

		}
		if (geometry.params) {

			if (geometry.angles) console.error(sHyperSphere + ': "settings.object.geometry.angles" has not effect if "settings.object.geometry.params" is exists');
			const params = geometry.params;
			params.oppositeVertice ||= this.ZeroArray();
			const vertice = [];
			for (let i = 0; i < params.oppositeVertice.length; i++) vertice.push(0);
			geometry.angles = [vertice, params.oppositeVertice];
			
		}
		if (geometry.positions) {
			const itemSize = this.dimension, positions = geometry.positions, anglesLength = positions.length / itemSize;
			if (classSettings.debug) {
				for (let i = 0; i < positions.length;) {
					let sum = 0
					for (let j = 0; j < itemSize; j++) sum += positions[i] * positions[i++];
					const r = Math.sqrt(sum),
						sphereR = (
							!classSettings.settings.options.playerOptions || classSettings.settings.options.playerOptions.max === null ?
								classSettings.r : classSettings.settings.options.playerOptions.min
						);
					if (Math.abs(r - sphereR) > 3.1e-8)
						console.error(sHyperSphere + ': Invalid geometry.positions. Radius ' + r + ' of vertice[' + ((i / itemSize) - 1) + '] does not equal ' + sphereR);
				}
			}
			geometry.angles = [];
			geometry.angles = new Proxy(geometry.angles, {
				get(target, name) {
					if(geometry.positions === null) {
						const verticeId = parseInt(name);
						if (!isNaN(verticeId)) {
							return _this.getVerticePolar(verticeId, settings.bufferGeometry.attributes.position);
						}
					}
					switch (name) {
						case 'length': 
							return anglesLength;
					}
//					console.error(sHyperSphere + ': Invalid geometry.angles name: ' + name);
					return target[name];
				}
			});
				
		} else geometry.angles = geometry.angles || this.defaultAngles();
		const anglesObject2Array = () => {
			
			const geometryAngles = geometry.angles;
			if (geometryAngles instanceof Array) return;
			const angles = [];
			Object.keys(geometryAngles).forEach((key) => angles[key] = geometryAngles[key]);
			geometry.angles = angles;
			
		}
		(classSettings.anglesObject2Array || anglesObject2Array)();

		if (!geometry.angles.isAnglesProxy) {
			
			const length = _this.dimension - 1;
			const sLongitude = 'longitude', longitudeShift = 1,
				sLatitude = 'latitude', latitudeShift = 2,
				sAltitude = 'altitude', altitudeShift = 3;
			geometry.angles = new Proxy(geometry.angles || this.defaultAngles(), {
	
				get: (angles, name) => {
	
					const verticeId = parseInt(name);
					if (!isNaN(verticeId)) {
						const position = settings.bufferGeometry.userData.position;
						if (verticeId >= angles.length) {
							if (verticeId >= position.length) {
		
								console.error(sHyperSphere + ': get vertice angles failed! verticeId = ' + verticeId + ' is great angles.length = ' + position.length);
								return;
								
							}
							return this.vertice2angles(position[verticeId])//сюда попадаем из вселенной
						}
						if (geometry.positions) {
							return this.getVerticePolar(verticeId, settings.bufferGeometry.attributes.position);
						}
						return new Proxy(angles[verticeId], {
	
							get: (verticeAngles, name) => {

								if (name === 'remove') {

									//удалить углы вершины settings.object.geometry.angles[verticeId].
									//После этого углы вершины вычисляются путем преобразования позиции вершины settings.bufferGeometry.attributes.position в соответствующие углы вершины
									for (let angleId = 0; angleId < verticeAngles.length; angleId++) verticeAngles[angleId] = NaN;
									return;
									
								}
								const angle0 = verticeAngles[0],
									verticeAnglesFromPosition = isNaN(angle0) ?
										this.vertice2angles(position[verticeId]) ://угол удален из settings.object.geometry.angles. Поэтому угол надо вычислить из позиции вершины.
										undefined;
								verticeAngles = new Proxy(verticeAngles, {

									get: (verticeAngles, name) => {

										const angleId = parseInt(name);
										if (!isNaN(angleId)) {
			
											if (angleId >= verticeAngles.length) return 0.0;
											return verticeAnglesFromPosition ? verticeAnglesFromPosition[angleId] : verticeAngles[angleId];
			
										}
										return verticeAngles[name];
										
									}
								});
								const angleId = parseInt(name);
								if (!isNaN(angleId)) {
	
									if (angleId >= verticeAngles.length) return 0.0;
									return verticeAngles[angleId];
	
								}
								switch (name) {
	
									case sLongitude: {
										
										const id = length - longitudeShift;
										return id < verticeAngles.length ? verticeAngles[id] : 0;
	
									}
									case sLatitude: {
										
										const id = length - latitudeShift;
										return id < verticeAngles.length ? verticeAngles[id] : 0;
	
									}
									case sAltitude: {
										
										const id = length - altitudeShift;
										return id < verticeAngles.length ? verticeAngles[id] : 0;
	
									}
									case 'length': return length;
									case 'forEach': return (item) => {
									
										for (let axisId = 0; axisId < length; axisId++) item(verticeAngles[axisId] != undefined ? verticeAngles[axisId] : 0, axisId);
	
									}
									case 'returnSub': return (angles) => {
	
										if (verticeAngles.length != angles.length) console.error('sHyperSphere: settings.object.geometry.angles sub failed! Invalid angles.length = ' + angles.length);
										const res = [];
										verticeAngles.forEach((verticeAngle, Id) => res.push(verticeAngle - angles[Id]));
										return res;
										
									}
	
								}
								return verticeAngles[name];
	
							},
							set: (verticeAngles, name, value) => {
	
								const angleId = parseInt(name);
								if (!isNaN(angleId)) {
	
									const angle = value;
									if (angleId >= length)
									{
	
										console.error(sHyperSphere + ': set vertice angles failed! angleId = ' + angleId + ' is great of verticeAngles.length = ' + verticeAngles.length);
										return false;

									}
									let angleOld = verticeAngles[angleId];
									const verticeAnglesFromPosition = isNaN(angleOld) ?
										this.vertice2angles(settings.bufferGeometry.userData.position[verticeId]) ://угол удален из settings.object.geometry.angles. Поэтому угол надо вычислить из позиции вершины.
										undefined;
									if (verticeAnglesFromPosition) angleOld = verticeAnglesFromPosition[angleId];
									if (angleOld != angle) {
	
										const range = angles.ranges[angleId];
										if ((angle < range.min) || (angle > range.max)) console.error(sHyperSphere + ': Set angle[' + angleId + '] = ' + angle + ' of the vertice ' + verticeId + ' is out of range from ' + range.min + ' to ' + range.max);
	
										if (!verticeAnglesFromPosition) verticeAngles[angleId] = angle;
										else verticeAnglesFromPosition[angleId] = angle;
										
										//если тут обновлять вершину то каждая вершина будет обноляться несколько раз в зависимости от количества углов. Сейчас вершина обновляется после обновления всех углов вершины
										if(_this.isSetPositionAttributeFromPoint != false) {

//											const position = verticeAnglesFromPosition ? this.a2v(verticeAnglesFromPosition) : undefined
											const position = this.a2v(verticeAnglesFromPosition ? verticeAnglesFromPosition : verticeAngles);
											_this.setPositionAttributeFromPoint(verticeId, position ? Position(position) : undefined);//обновляем только одну ось в декартовой системе координат
											_this.bufferGeometry.attributes.position.needsUpdate = true;
	
										}
										
										//если тут обновлять гиперсферу, то будет тратиться лишнее время, когда одновременно изменяется несколько вершин
										//Сейчас я сначала изменяю все вершины, а потом обновляю гиперсферу
										//_this.update(verticeId);
	
									}
	
								} else {

									const editPosition = (shift) => {
										
										const verticeAnglesNew = [], angleIdNew = verticeAngles.length - shift, verticeAnglesOld = classSettings.settings.object.geometry.angles[verticeId];
										for(let i = 0; i < verticeAngles.length; i++) verticeAnglesNew.push(angleIdNew === i ? value : verticeAnglesOld[i]);
										const timeId = classSettings.settings.guiPoints ? classSettings.settings.guiPoints.timeId : 0, vertice = this.a2v(this.Vertice(verticeAnglesNew), classSettings.overriddenProperties.r(timeId));
										this.setPositionAttributeFromPoint(verticeId, Position(vertice), timeId);
										classSettings.settings.object.geometry.angles.needsUpdate;
										
									}
									switch (name) {
	
										case sLongitude:
											editPosition(longitudeShift);
											return true;
										case sLatitude:
											editPosition(latitudeShift);
											return true;
										case sAltitude:
											editPosition(altitudeShift);
											return true;
											
									}
									verticeAngles[name] = value;
	
								}
								return true;
	
							}
	
						});
	
					}
					switch (name) {
	
						case 'deleteAngles': return () => { angles.length = 0; };
						case 'isAnglesProxy': return true;
						case 'pushRandomAngle': return () => {
	
							const verticeAngles = [];
							_this.pushRandomAngle(verticeAngles);
							angles.push(verticeAngles);
	
						}
						case 'push': return (verticeAngles) => {
	
							for (let angleId = 0; angleId < verticeAngles.length; angleId++) {
	
								const angle = verticeAngles[angleId], range = angles.ranges[angleId];
								if ((angle < range.min) || (angle > range.max)) console.error(sHyperSphere + ': Vertice angle[' + angleId + '] = ' + angle + ' is out of range from ' + range.min + ' to ' + range.max);
	
							}
							angles.push(verticeAngles);
	
						}
						case 'guiLength': return angles.length;
						case 'player': return this.anglesPlayer();
						case 'needsUpdate':
							classSettings.settings.bufferGeometry.attributes.position.needsUpdate = true;
							classSettings.settings.bufferGeometry.attributes.color.needsUpdate = true;
							return true;
	
					}
					return angles[name];
	
				},
				//set settings.object.geometry.angles
				set: (aAngles, name, value) => {
	
					switch (name) {
	
						case 'guiLength'://изменилось количество вершин
							if (value < 2) return true;
							const angles = settings.object.geometry.angles;
							for (let i = aAngles.length; i < value; i++) angles.pushRandomAngle();//add vertices
							aAngles.length = value;//remove vertice
	
							//update buffer
							this.setPositionAttributeFromPoints(angles, true);
							aAngles.length = value;//remove vertices
							if (classSettings.edges) {//Для экономии времени не добавляю ребра если на холст вывожу только вершины
	
								_this.removeMesh();
								_this.pushEdges();
	
							}
							else _this.project();
							return true;
						case 'length':
							aAngles.length = value;
							return true;
	
					}
					const i = parseInt(name);
					if (!isNaN(i)) {

						if (!isNaN(aAngles[i][0])) {
							
							aAngles[i]= value;
							const object = _this.object3D;
							if (object) {
								
								object.userData.myObject.setPositionAttributeFromPoint(i, _this.angles2Vertice(value));
								_this.bufferGeometry.attributes.position.needsUpdate = true;
		
							}

						} else {
							
							const timeId = settings.guiPoints ?
									settings.guiPoints.timeId === undefined ?
										settings.options.player.getTimeId() :
										settings.guiPoints.timeId :
									0,
								vertice = this.a2v(value, classSettings.overriddenProperties.r(timeId));
							if (classSettings.compute && classSettings.compute.config.LOG) console.log('Step:' + timeId + ' Point:' + this.getPositionData(i, timeId).verticeId + '. x=' + vertice.x + ' y=' + vertice.y + ' z=' + vertice.z + ' w=' + vertice.w + ',alt=' + value.altitude + ' lat=' + value.latitude + ' lon=' + value.longitude);
							if (!classSettings.overriddenProperties.pushMiddleVertice(timeId, value))
								this.setPositionAttributeFromPoint(i, vertice, timeId);
							
						}
	
					}
					else aAngles[name] = value;
					return true;
	
				}
	
			});
			if (settings.object.geometry.params) {

				const params = settings.object.geometry.params, angles = settings.object.geometry.angles;
				params.oppositeVertice = angles[1];
				
			}

		}
		this.anglesPlayer = (timeId) => {

			const playerProxy = new Proxy({}, {
						
				get: (player, name) => {

					switch (name) {

						case 'id': return timeId != undefined ? timeId : classSettings.settings.options.player ? classSettings.settings.options.player.getTimeId() : 0;
						case 't': return classSettings.settings.options.player ? classSettings.settings.options.player.getTime(timeId) : 0;
						case 'r': return playerProxy.t * classSettings.r;
							
					}
					return player[name];
					
				},
				
			});
			return playerProxy;
			
		}
		{//hide angles
			
			const angles = settings.object.geometry.angles;
	
			//Angles range
			angles.ranges = [];
			for (let angleId = 0; angleId < this.dimension - 1; angleId++) {
	
				let range = {}
				switch (this.dimension - 2 - angleId) {
	
					case 0:
						range = anglesRange.longitude;
						break;
					case 1:
						range = anglesRange.latitude;
						break;
					case 2:
						range = this.altitudeRange;
						break;
					default: console.error(sHyperSphere + ': vertice angles ranges. Invalid angleId = ' + angleId);
	
				}
				angles.ranges.push(range);
	
			}
	
			//angles[0][0] = 10;//error hyperSphere.js:548 HyperSphere: Set angle[0] = 10 of the vertice 0 is out of range from -1.5707963267948966 to 1.5707963267948966
			if (angles.count != undefined)
				for (let i = angles.length; i < angles.count; i++) angles.pushRandomAngle();

		}
		settings.object.geometry.position = new Proxy(settings.object.geometry.position || [], {

			get: (target, name) => {

				let _position = settings.object.geometry.angles;
				let i = parseInt(name);
				if (!isNaN(i)) {

					if (settings.object.geometry.times){} else {

						if (i > _position.length) console.error(sHyperSphere + ': position get. Invalid index = ' + i + ' position.length = ' + _position.length);
						else if (i === _position.length)
							settings.object.geometry.angles.pushRandomAngle();

					}
					const _vertice = _position[i],
						timeId = _position.player.id,
						angle2Vertice = () => {

							const vertice = _this.angles2Vertice(i, timeId);
							if (classSettings.debug) {
	
								const sum = vertice.radius, r = classSettings.overriddenProperties.r(timeId);
								if (Math.abs(sum - r) > 9.5e-8)
									console.error(sHyperSphere + ': Invalid vertice[' + i + '] sum = ' + sum + '. r = ' + r);
	
							}
							return vertice;
	
						}
					return new Proxy(angle2Vertice(), {

						get: (vertice, name) => {

							switch (name) {

								//расстояние между вершинами по прямой в декартовой системе координат
								//Если надо получить расстояние между вершинами по дуге в полярной системе координат, то надо вызвать 
								//classSettings.settings.object.geometry.position.angles[verticeId].distanceTo
								case 'distanceTo': return (verticeTo) => {

									if (verticeTo.length != vertice.length) {

										console.error(sHyperSphere + ': vertice.distanceTo. Invalid vertice.length.');
										return;

									}
									let distance = 0;
									vertice.forEach((axis, i) => distance += Math.pow(axis - verticeTo[i], 2));
									return Math.sqrt(distance);

								}
								case 'edges':

									_vertice.edges = _vertice.edges || new Proxy([], {

										get: (edges, name) => {

											switch (name) {

												case 'push': return (edgeId, verticeId) => {

													const sPush = sHyperSphere + ': Vertice' + (verticeId === undefined ? '' : '[' + verticeId + ']') + '.edges.push(' + edgeId + '):';

													if (edges.length >= _this.verticeEdgesLength) {

														console.error(sPush + ' invalid edges.length = ' + edges.length);
														return;

													}
													//find for duplicate edgeId
													for (let j = 0; j < edges.length; j++) {

														if (edges[j] === edgeId) {

															console.error(sPush + ' duplicate edgeId: ' + edgeId);
															return;

														}

													}

													edges.push(edgeId);

												}

											}
											return edges[name];

										},
									});
									return _vertice.edges;

								case 'angles': return _vertice;
								case 'vector':
									//для совместимости с Player.getPoints. Туда попадает когда хочу вывести на холст точки вместо ребер и использую дя этого MyPoints вместо ND
									const vertice2 = vertice[2], vertice3 = vertice[3];
									//Если вернуть THREE.Vector4 то будет неправильно отображаться цвет точки
									if (vertice3 === undefined)
										return new three.THREE.Vector3(vertice[0], vertice[1], vertice2 === undefined ? 0 : vertice2);
									return new three.THREE.Vector4(vertice[0], vertice[1], vertice2 === undefined ? 0 : vertice2, vertice3 === undefined ? 1 : vertice3);
								case 'x': return vertice[0];
								case 'y': return vertice[1];
								case 'z': return vertice[2];
								case 'w': return vertice[3];//для совместимости с Player.getColors. Туда попадает когда хочу вывести на холст точки вместо ребер и использую для этого MyPoints вместо ND
								case 'toJSON': return (item) => {

									let res = '[';
									vertice.forEach(axis => { res += axis + ', ' })
									return res.substring(0, res.length-2) + ']';
										
								}
								case 'timeId': return timeId;

							}
							if (!isNaN(parseInt(name))) return vertice[name] === undefined ? 0 : vertice[name];
							return vertice[name];

						},
						set: (vertice, name, value) => {

							switch (name) {

								case 'edges':
									_vertice[name] = value;
									if (value === undefined) delete _vertice[name];
									return true;

							}
							vertice[name] = value;
							return true;

						}

					});

				}
				switch (name) {

					case 'angles': return new Proxy(_position, {

						get: (angles, name) => {

							switch (name) {

								case 'length': return angles.length;
								case 'player': return angles.player;

							}
							const verticeId = parseInt(name);
							if (isNaN(verticeId)) {

								console.error(sHyperSphere + ': Get vertice angles failed. Invalid verticeId = ' + verticeId);
								return;

							}
							const vertice = new Proxy(angles[name], {

								get: (angles, name) => {

									switch (name) {

										//идентификаторы всех вершин, которые связаны с текущей вершиной через ребра
										case 'oppositeVerticesId': return new Proxy(angles.edges, {

											get: (verticeEdges, name) => {

												const i = parseInt(name);
												if (!isNaN(i)) {

													const edge = settings.object.geometry.indices.edges[verticeEdges[i]];
													if (verticeId === edge[0]) return edge[1];
													if (verticeId === edge[1]) return edge[0];
													console.error(sHyperSphere + ': Get oppositeVerticesId failed.');
													return;

												}
												return verticeEdges[name];

											}

										});

									}
									return angles[name];

								},

							});
							return classSettings.distanceOfVertices ? classSettings.distanceOfVertices.verticeProxy(vertice, classSettings, this, verticeId, position) : vertice;

						},
						set: (angles, name, value) => {

							const verticeId = parseInt(name);
							if (!isNaN(verticeId)) {

								this.setPositionAttributeFromPoint(verticeId, this.a2v(value/*, classSettings.overriddenProperties.r(classSettings.settings.guiPoints ? classSettings.settings.guiPoints.timeId : 0)*/));
								this.bufferGeometry.attributes.position.needsUpdate = true;

							} else angles[name] = value;
							return true;

						}
						
					});
					case 'count': return _position.count === undefined ? _position.length : _position.count;
					case 'forEach': return (item) => {

						const pos = classSettings.overriddenProperties.position;
						for (let verticeId = 0; verticeId < pos.length; verticeId++) item(pos[verticeId], verticeId);
					
					}
					case 'length': return _position.length;
					case 'push': return (position) => { console.error(sHyperSphere + ': deprecated push vertice. Use "settings.object.geometry.angles.pushRandomAngle()" instead.'); };

					//for debug
					case 'test': return () => {

						if (!classSettings.debug) return;

						_position.forEach((verticeAngles, verticeId) => {

							/*
							//for testing please uncommet the "//test for angles range" in the http://localhost/anhr/commonNodeJS/master/HyperSphere/Examples/hyperSphere.html page
							let sLog = 'vertice[' + verticeId + '] angles test:\n   verticeAngles[';
							verticeAngles.forEach(angle => sLog = sLog + angle + ', ');
							sLog = sLog + ']\nnormalizedAngles['
							_this.normalizeVerticeAngles(verticeAngles).forEach(angle => sLog = sLog + angle + ', ');
							console.log(sLog + ']');
							*/

							
							const vertice = settings.object.geometry.position[verticeId], strVerticeId = 'geometry.position[' + verticeId + ']'
							_this.TestVertice(vertice, strVerticeId);
							vertice.edges.forEach(edgeId => {

								if (typeof edgeId !== "number") console.error(sHyperSphere + ': position.test()', strVerticeId = 'position(' + verticeId + ')' + '. ' + strVerticeId + '. Invalid edgeId = ' + edgeId);

							});

						})
					}

				}
				return target[name];//Обращение к settings.object.geometry.position Proxy низшего уровня

			},
			//set settings.object.geometry.position
			set: (target, name, value) => {

				const _position = settings.object.geometry.angles;
				const i = parseInt(name);
				if (!isNaN(i)) {

					if (value instanceof Array === true) {//для совместимости с Player.getPoints. Туда попадает когда хочу вывести на холст точки вместо ребер и использую дя этого MyPoints вместо ND

						console.warn(sHyperSphere + ': Set vertice was deprecated. Use set angle instead.')
						const angles = this.vertice2angles(value);
						if (classSettings.debug) {

							const angles2vertice = this.angles2Vertice(angles);
							if (angles2vertice.length != value.length) console.error(sHyperSphere + ': Set vertice failed. angles2vertice.length = ' + angles2vertice.length + ' is not equal value.length = ' + value.length);
							const d = 0;
							angles2vertice.forEach((axis, i) => { if (Math.abs(axis - value[i]) > d) console.error(sHyperSphere + ': Set vertice failed. axis = ' + axis + ' is not equal to value[' + i + '] = ' + value[i]) });

						}
						settings.object.geometry.position[i].angles(angles);

					}

				} else _position[name] = value;
				return true;

			}

		});
		const position = settings.object.geometry.position;
		
		//иммитация наследования классов
		classSettings.settings.overriddenProperties.positionOffsetId = (positionId) => {
			
			const settings = classSettings.settings;
			return settings.bufferGeometry.userData.timeId * settings.object.geometry.angles.length + positionId;
			
		}
		if (!classSettings.overriddenProperties) classSettings.overriddenProperties = {};
		const overriddenProperties = classSettings.overriddenProperties;
		if (!overriddenProperties.getPositionTimeId) overriddenProperties.getPositionTimeId = () => { return 0; }//В гиперсфере, не входящей во вселенную, положение вершины не зависит от времени
		if (!overriddenProperties.getVerticePosition) overriddenProperties.getVerticePosition = (verticeId, timeId) => {
			const positionData = this.getPositionData(verticeId, timeId);
			const position = classSettings.settings.bufferGeometry.attributes.position,
				array = position.array, positionId = positionData.positionId;
			return {
				get x() { return array[positionId + 0]; },
				set x(value) { array[positionId + 0] = value; },
				get y() { return array[positionId + 1]; },
				set y(value) { array[positionId + 1] = value; },
				get z() { return array[positionId + 2]; },
				set z(value) { array[positionId + 2] = value; },
				get w() { return array[positionId + 3]; },
				set w(value) { array[positionId + 3] = value; },
			}
		}
		if (!overriddenProperties.oppositeVertice) overriddenProperties.oppositeVertice = (oppositeAngleId) => { return position[oppositeAngleId]; }
		if (!overriddenProperties.position) Object.defineProperty(overriddenProperties, 'position', { get: () => { return position; }, });
		if (!overriddenProperties.position0) Object.defineProperty(overriddenProperties, 'position0', { get: () => { return position; }, });
		if (!overriddenProperties.updateVertices) overriddenProperties.updateVertices = (vertices) => {

			if (vertices.length != position.length) console.error(sHyperSphere + ': classSettings.overriddenProperties.updateVertices(). Invalid vertices.length = ' + vertices.length);
			for (let verticeId = 0; verticeId < position.length; verticeId++)
				position.angles[verticeId] = vertices[verticeId];
			this.bufferGeometry.attributes.position.needsUpdate = true;
			
		}
		if (!overriddenProperties.vertices) overriddenProperties.vertices = () => { return []; }
		if (!overriddenProperties.r) overriddenProperties.r = () => { return classSettings.r; }
		if (!overriddenProperties.rTime) overriddenProperties.rTime = (timeId) => {
			
			const settings = classSettings.settings;
//			return classSettings.overriddenProperties.r(settings.guiPoints ? settings.guiPoints.timeId : settings.options.player === false ? 0 : settings.options.player.getTimeId());
			return classSettings.overriddenProperties.r(
				timeId != undefined ? timeId :
					settings.guiPoints ?
						settings.guiPoints.timeId === undefined ?
							settings.options.player.getTimeId():
							settings.guiPoints.timeId :
						settings.options.player === false ?
							0 :
							settings.options.player.getTimeId());
		
		}
		if (!overriddenProperties.pushMiddleVertice) overriddenProperties.pushMiddleVertice = () => {}
		if (!overriddenProperties.angles) overriddenProperties.angles = (anglesId) => { return this.Vertice(classSettings.settings.object.geometry.angles[anglesId]); }
		if (!overriddenProperties.verticeAngles) overriddenProperties.verticeAngles = (anglesCur, verticeId) => { return anglesCur[verticeId];}
		if (!overriddenProperties.verticeText) overriddenProperties.verticeText = (intersection, text) => { return text(classSettings.settings.object.geometry.angles,  this.searchNearestEdgeVerticeId(intersection.index, intersection)); }
		if (!overriddenProperties.text) overriddenProperties.text = () => { return ''; }
		if (!overriddenProperties.onSelectSceneEndSetDrawRange) overriddenProperties.onSelectSceneEndSetDrawRange = (timeId) => {}

		//нужно для classSettings.settings.object.geometry.times в проекте universe
		//В этом случае нужно знать количество углов вершины еще до того как будет получена Universe.hyperSphere.dimension
		classSettings.dimension = this.dimension;

		this.pointLength = () => { return this.dimension > 2 ? this.dimension : 3; }//itemSize of the buiffer.attributes.position должен быть больше 2. Иначе при копировании из буфера в THREE.Vector3 координата z = undefined
		this.getPoint = (anglesId, timeId) => {

			const angles = typeof anglesId === "number" ? classSettings.overriddenProperties.angles(anglesId, timeId) : anglesId;
			const vertice = this.a2v(angles);//, r);
			if (this.classSettings.debug && this.classSettings.debug.testVertice){
	
				const vertice2angles = this.vertice2angles(vertice),
					angles2vertice = this.a2v(vertice2angles);//, r);
				const value = vertice;
				if (angles2vertice.length != value.length) console.error(sHyperSphere + ': Set vertice failed. angles2vertice.length = ' + angles2vertice.length + ' is not equal value.length = ' + value.length);
				const d = 4e-15;
				angles2vertice.forEach((axis, i) => { if(Math.abs(axis - value[i]) > d) console.error(sHyperSphere + ': Set vertices[' + anglesId + '] failed. axis = ' + axis + ' is not equal to value[' + i + '] = ' + value[i]) } );
				
			}
			const proxyVertice = new Proxy(vertice, {

				get: (vertice, name) => {

					switch (name) {

						case 'x': return vertice[0];
						case 'y': return vertice[1];
						case '2':
						case 'z':
							const axisZ = vertice[2];
							return axisZ != undefined ? axisZ : 0;//В двумерной гиперсфере (окружности) координата Z = 0
						case 'w': return vertice[3];
						case 'length':
							const length = vertice.length;
							return length > 2 ? length : 3;
						case 'forEach': return (item) => { for (let verticeId = 0; verticeId < proxyVertice.length; verticeId++) item(proxyVertice[verticeId], verticeId); }

					}
					return vertice[name];

				},

			});
			return proxyVertice;
		
		}

		this.searchNearestEdgeVerticeId = (verticeId, intersection) => {

			if (!classSettings.edges.project) return verticeId;
			if (intersection.nearestEdgeVerticeId != undefined) return intersection.nearestEdgeVerticeId;
			const array = intersection ? intersection.object.geometry.index.array : undefined, edge = array ? [array[intersection.index], array[intersection.index + 1]] : [];
			let minDistance = Infinity;//, pointId;
			const position = intersection.object.geometry.attributes.position,
				point = intersection.point ? intersection.point : new THREE.Vector3().fromBufferAttribute(position, intersection.index),
				distance = (i) => {
				
				const pointIndex = edge[i],
					distance = point.distanceTo(new THREE.Vector3().fromBufferAttribute(position, pointIndex));
				if (minDistance > distance) {

					minDistance = distance;
					intersection.nearestEdgeVerticeId = pointIndex;

				}

			}
			distance(0);
			distance(1);
			return intersection.nearestEdgeVerticeId;

		}
		this.getRotateLatitude = (i) => i === (this.dimension - 3) ? anglesRange.rotateLatitude : 0;
		this.onSetPositionAttributeFromPoint = (verticeId) => {

			const verticeAngles = settings.object.geometry.angles[verticeId];
			//после вычисления позиции вершины settings.bufferGeometry.attributes.position Углы вершины вычисляются из ее позиции.
			verticeAngles.remove;//Поэтому углы вершины больше не нужны и их удаляем
			
		}
		this.setPositionAttributeFromPoints(settings.object.geometry.angles);//itemSize of the buiffer.attributes.position должен быть больше 2. Иначе при копировании из буфера в THREE.Vector3 координата z = undefined
		delete this.onSetPositionAttributeFromPoint;

		settings.object.geometry.indices = settings.object.geometry.indices || [];
		if (!(settings.object.geometry.indices instanceof Array)) {

			const indices = [];
			Object.keys(settings.object.geometry.indices).forEach((key) => indices[key] = settings.object.geometry.indices[key]);
			settings.object.geometry.indices = indices;

		}
		const indices = settings.object.geometry.indices;
		indices[0] = indices[0] || [];
		if (indices.edges)
			if (indices.edges instanceof Array) {

				indices[0] = indices.edges;
				indices[0].count = indices.edges.length;

			} else {

				const edges = indices[0];
				Object.keys(indices.edges).forEach((key) => edges[key] = indices.edges[key]);
				indices.edges = edges;

			}
		indices.edges = new Proxy(indices[0], {

			get: (_edges, name) => {

				const edgeId = parseInt(name);
				if (!isNaN(edgeId)) {

					let edge = _edges[edgeId];
					return edge;

				}
				const setVertice = (edge, edgeVerticeId, verticeId, edgeId) => {

					if (verticeId >= position.length) verticeId = 0;
					const vertice = position[verticeId];//push random vertice if not exists
					if (edgeVerticeId != undefined) edge[edgeVerticeId] = verticeId;

					vertice.edges.push(edgeId === undefined ? _edges.length : edgeId, verticeId);

				}
				switch (name) {

					case 'setVertices': return () => {

						if (_edges.length > 0) _this.boTestVertice = false;

					}
					case 'push': return (edge = []) => {

						let vertice0Id = edge[0] === undefined ? _edges.length : edge[0],
							vertice1Id = edge[1] === undefined ? _edges.length + 1 : edge[1];
						const sPushEdge = ': Push edge. '
						if ((vertice0Id >= position.length) || (vertice1Id >= position.length)) {

							console.error(sHyperSphere + sPushEdge + 'edge[' + vertice0Id + ', ' + vertice1Id + ']. Invalid vertice range from 0 to ' + (position.length - 1));
							return;

						}
						if ((position[vertice0Id].edges.length >= _this.verticeEdgesLength) || (position[vertice1Id].edges.length >= _this.verticeEdgesLength))
							return;//Не добавлять новое ребро если у его вершин количество ребер больше или равно _this.verticeEdgesLength
						setVertice(edge, 0, vertice0Id);
						setVertice(edge, 1, vertice1Id);
						if (classSettings.debug) {

							if (edge.length != 2) console.error(sHyperSphere + sPushEdge + 'Invalid edge.length = ' + edge.length);
							else if (edge[0] === edge[1]) console.error(sHyperSphere + sPushEdge + 'edge = [' + edge + '] Duplicate vertices.');
							_edges.forEach((edgeCur, i) => { if (((edgeCur[0] === edge[0]) && (edgeCur[1] === edge[1])) || ((edgeCur[0] === edge[1]) && (edgeCur[1] === edge[0]))) console.error(sHyperSphere + sPushEdge + 'edges[' + i + ']. Duplicate edge[' + edge + ']') });

						}

						return _edges.push(edge);

					}
					case 'pushEdges': return (edge = []) => {

						_edges.count = _edges.count || 3;
						for (let i = 0; i < _edges.count; i++) {

							const edge = _edges[i];
							if (edge) {

								setVertice(edge, 0, edge[0], i);
								setVertice(edge, 1, edge[1], i);

							} else {

								if (i === (_edges.count - 1)) indices.edges.push([settings.object.geometry.position.length - 1, 0])//loop edges
								else indices.edges.push();

							}

						}

					}

				}
				return _edges[name];

			},
			//set indices.edges
			set: (_edges, name, value) => {

				switch (name) {

					case 'length':
						const position = settings.object.geometry.position;
						for (let i = value; i < settings.object.geometry.position.length; i++) position[i].edges = undefined;//delete position[i].edges;
						break;

				}
				_edges[name] = value;
				return true;

			}

		});
		indices.edges.setVertices();

		this.getPositionItem = (vertice, name) => {

			switch (name) {

				case 'radius': 
					let r = 0;
					vertice.forEach(axis => r += axis * axis);
					return Math.sqrt(r);

			}

		}

		this.setPositionItem = (positionId, name, value) => {

			switch (name) {

				case 'radius': 
					const guiPoints = _this.object3D.userData.myObject.guiPoints;
//												guiPoints.verticeId = undefined;
					const timeId = guiPoints.timeId != undefined ? guiPoints.timeId : 0;
					const verticeId = positionId - settings.object.geometry.angles.length * timeId;
					guiPoints.verticeId = verticeId;
//					const verticeAngles = classSettings.overriddenProperties.verticeAngles(guiPoints.timeAngles, guiPoints.verticeId);
					const verticePosition = classSettings.overriddenProperties.getVerticePosition(verticeId, timeId);
					const verticeAngles = classSettings.utils.cartesianToPolar(verticePosition);
					_this.setPositionAttributeFromPoint(verticeId, classSettings.utils.polarToCartesian(verticeAngles, value), timeId);
					return;

			}

		}

		this.axisName = (angleId) => {

			//Localization

			const lang = [

				'Altitude',
				'Latitude',
				'Longitude',

			]

			switch (options.getLanguageCode()) {

				case 'ru'://Russian language

					lang[0] = 'Высота';
					lang[1] = 'Широта';
					lang[2] = 'Долгота';
					break;

			}
			return lang[angleId + 4 - _this.dimension];

		}

		//Localization

		const getLanguageCode = options.getLanguageCode;

		const lang = {

			advansed: 'Advansed',

			angles: 'Angles',
			anglesTitle: 'Polar coordinates.',

			angle: 'Angle',

			edges: 'Edges',
			edgesTitle: 'Edges indexes of the vertice',
			oppositeVertice: 'Opposite vertice',

			highlightEdges: 'Highlight',
			highlightEdgesTitle: 'Highlight edges of the vertice.',

			middleVertice: 'Middle vertice',
			middleVerticeTitle: 'Find middle vertice between opposite vertices.',

			randomMiddleVertice: 'Random middle vertice',
			randomMiddleVerticeTitle: 'Middle vertice is random value',

			plane: 'Plane',
			planes: 'Planes',
			planesTitle: 'Planes of rotation of angles.',

			randomCloud: 'Random Cloud',
			randomCloudTitle: 'Cloud of random deviations of vertice coordinates.',

			radius: 'Radius',
			radiusTitle: 'Hypersphere radius.',

			sigma: 'Sigma',
			sigmaTitle: 'The fraction of the radius over which the vertice is "spread out" randomly.',

			uniformity: 'Uniformity',
			uniformityTitle: `The uniformity of the distribution of vertices in a random cloud surrounding a reference point on the surface of a hypersphere.
It is defined by the number of points located in the hemisphere closest to the reference point versus the number of points located in the hemisphere opposite to the reference point.
For example, if all points in the cloud are situated close to the reference point, the uniformity would be 100|0.
If all points in the cloud are distributed uniformly across the hypersphere, the uniformity would be approximately 50|50.`,
		
			defaultButton: 'Default',
			defaultAnglesTitle: 'Restore default angles.',

			notSelected: 'not selected',
			arc: 'Arc',

			pointId: "Point Id",
			edgeId: "Edge Id",

		};

		const _languageCode = getLanguageCode();

		switch (_languageCode) {

			case 'ru'://Russian language

				lang.advansed = 'Дополнительно';

				lang.angles = 'Углы';
				lang.anglesTitle = 'Полярные координаты.';

				lang.angle = 'Угол';

				lang.edges = 'Ребра';
				lang.edgesTitle = 'Индексы ребер, имеющих эту вершину';
				lang.oppositeVertice = 'Противоположная вершина';

				lang.highlightEdges = 'Выделить';
				lang.highlightEdgesTitle = 'Выделить ребра этой вершины.';

				lang.middleVertice = 'Средняя';
				lang.middleVerticeTitle = 'Найти среднюю вершину между противоположными вершинами.';

				lang.plane = 'Плоскость';
				lang.planes = 'Плоскости';
				lang.planesTitle = 'Плоскости вращения углов.';

				lang.randomCloud = 'Случайное облако';
				lang.randomCloudTitle = 'Облако случайных отклонений координат вершин.';

				lang.radius = 'Радиус';
				lang.radiusTitle = 'Радиус гиперсферы.';

				lang.sigma = 'Sigma';
				lang.sigmaTitle = 'Доля радиуса, на которую случайно «размазана» вершина.';

				lang.uniformity = 'Равномерность';
				lang.uniformityTitle = `Равномерность распределения вершин случайного облака, окружающего исходную точку на поверхности гиперсферы.
Определяется как количество точек, находящихся в ближайшей к исходной точки полусферы и количеству точек, находящихся в противоположной от исходной точки полусферы.
Например если все точки облака расположены близко к исходнгой точке, то рвномерность будет равна 100|0.
Если все точки облака расположены равномерно по гиперсфере, то равномерность будет приблизительно равна 50|50.`;

				lang.defaultButton = 'Восстановить';
				lang.defaultAnglesTitle = 'Восстановить углы по умолчанию';

				lang.notSelected = 'Не выбрано';
				lang.arc = 'Дуга';

				lang.pointId = 'Индекс вершины';
				lang.edgeId = 'Индекс ребра';

				break;
			default://Custom language

		}

		//Эту функцию надо содать до вызова this.pushEdges(); потому что когда используется MyPoints для вывода на холст вершин вместо ребер,
		//вызывается this.project вместо this.pushEdges()
		/**
		 * Projects the hypersphere onto the canvas.
		 * @param {THREE.Scene} scene [THREE.Scene]{@link https://threejs.org/docs/index.html?q=sce#api/en/scenes/Scene}
		 * @param {object} [params={}] The following parameters are available
		 * @param {object} [params.center={x: 0.0, y: 0.0, z: 0.0}] center of the hypersphere
		 * @param {float} [params.center.x=0.0] X axis of the center
		 * @param {float} [params.center.y=0.0] Y axis of the center
		 * @param {float} [params.center.z=0.0] Z axis of the center
		 */
		this.project = (scene, params = {}) => {

			if (scene) {

				_this.classSettings.projectParams = _this.classSettings.projectParams || {};
				_this.classSettings.projectParams.scene = scene;

			} else scene = _this.classSettings.projectParams.scene;

			let nd, myPoints;
			/**
			 * Is the edges displaying on the canvas?
			 * @returns True - yes. False - otherwise.
			 */
			this.isDisplayEdges = () => { return nd != undefined; }
this.object = () => {

	console.warn(sHyperSphere + ': this.object() a was deprecated. Use this.object3D instead')
	return nd && nd.object3D ? nd.object3D : myPoints ? myPoints : undefined;

}
			Object.defineProperty(this, 'object3D', {

				get: () => { return nd && nd.object3D ? nd.object3D : myPoints ? myPoints : undefined; },

			});
			const aAngleControls = [];

			this.objectOpacity = 0.3;
			this.opacity = (transparent = true, opacity = this.objectOpacity) => {

				if (!nd) {

					//myPoints = undefined если
					//Открыть http://localhost/anhr/commonNodeJS/master/HyperSphere/Random/Vertice/Examples/randomVertice1D.html
					//Выбрать Meshes\Select\Random vertice
					//поставить птичку Hypersphere\cloud
					if (myPoints) myPoints.userData.opacity(transparent ? opacity : 1);
					
				}else nd.object3Dopacity = opacity;

			}

			const removeObject = (object) => {

				if (!object) return;
				if (options.eventListeners) options.eventListeners.removeParticle(object);
				scene.remove(object);

			}

			//remove previous hypersphere
			this.remove = (scene) => {

				if (classSettings.boRemove === false) return;
				for (var i = scene.children.length - 1; i >= 0; i--) {

					const child = scene.children[i];
					this.remove(child);
					removeObject(child);

				}

			}
			this.remove(scene);
			this.removeHyperSphere = () => {

				const object = _this.object3D;
				if (nd) nd = undefined;
				if (myPoints) myPoints = undefined;
				removeObject(object);

			}
			this.removeMesh = () => {

				settings.object.geometry.indices.edges.length = 0;
				_this.remove(classSettings.projectParams.scene);
				if (nd) nd = undefined;
				if (myPoints) myPoints = undefined;

			}

			this.Test();

			this.color();

			if (this.setW) this.setW();

			this.update = (verticeId, changedAngleId, timeId) => {

				const points = nd && (nd.object3D.visible === true) ? nd.object3D : myPoints;
				this.bufferGeometry.attributes.position.needsUpdate = true;
				this.bufferGeometry.attributes.color.needsUpdate = true;
				if (settings.options.axesHelper)
					settings.options.axesHelper.updateAxes();
				const guiSelectPoint = settings.options.guiSelectPoint;
				if (guiSelectPoint) {

					guiSelectPoint.update(true);
					guiSelectPoint.exposePosition();
					const setControl = (control) => {

						if (!control || !control.getValue()) return;
						control.setValue(false);
						control.setValue(true);

					}
					setControl(aAngleControls.cHighlightEdges);
					setControl(aAngleControls.cMiddleVertice);

					if (aAngleControls.cross) {

						aAngleControls.cross.position.copy(settings.object.geometry.position[aAngleControls.oppositeVerticeId]);
						if (aAngleControls.cross.position.z === undefined) aAngleControls.cross.position.z = 0;

					}

					if (aAngleControls.arc) aAngleControls.createArc();

					if (aAngleControls.planes) {
						if (changedAngleId != undefined) aAngleControls.planes.update(changedAngleId);
						else for(let i = 0; i < aAngleControls.length; i++) aAngleControls.planes.update(i);
					}

					if (
						aAngleControls.cRadius && 
						//обновлять aAngleControls.cRadius только кода изменился номер вершины
						(aAngleControls.cRadius.object.verticeId != undefined) && (aAngleControls.cRadius.object.verticeId != aAngleControls.verticeId)
					) aAngleControls.cRadius.setValue(settings.bufferGeometry.userData.position[(timeId ? settings.object.geometry.angles.length * timeId : 0) + verticeId].radius);

					if (aAngleControls.cloud) aAngleControls.cloud.update();
				}

			}
			this.updateCRadius = () => {
				const r = classSettings.overriddenProperties.rTime();
				const cRadius = aAngleControls.cRadius;
				if (!cRadius) return;
				const input = cRadius.domElement.querySelector( 'input' ), readOnly = input.readOnly;
				input.readOnly = false;
				cRadius.object[cRadius.property] = r;
				cRadius.initialValue = r;
				cRadius.updateDisplay();
				input.readOnly = readOnly;
				
			}
			this.projectGeometry = () => {
				const raycaster = {
					text: (intersection) => {

						return classSettings.overriddenProperties.verticeText(intersection, (angles, index) => {

							let text = //'\n' + lang.angles + ':'
								classSettings.overriddenProperties.text(/*tab*/'', angles, lang)
								+ '\n' + lang.pointId + ': ' + index
								+ '\n' + lang.angles + ':'
							angles[index].forEach((axisAngle, angleId) => { text += '\n\t' + this.axisName(angleId) + ': ' + axisAngle })
							return text;

						});

					},
				}
				this.line = (settings, r) => {

					const options = classSettings.settings.options;
					settings.object.geometry.indices ||= {};
					settings.object.geometry.indices.edges ||= false;
					return this.newHyperSphere(
						//Если не делать копию classSettings.settings.options, то изменится classSettings.settings.options.scales.w.min и max,
						//что приведет к неправильному цвету вершины в universe при ее ручном изменении
						{

							player: options.player,
							getLanguageCode: options.getLanguageCode,
							guiSelectPoint: options.guiSelectPoint,
							renderer: options.renderer,
							palette: options.palette,
							setPalette: options.setPalette,
							scales: options.scales,
							point: { size: options.point.size, }
							
						},
						{

							cookieName: settings.cookieName,
							boRemove: false,
							boGui: false,
							edges: settings.edges === undefined ? {

								project: settings.randomArc ? false : true,//Если линия создается в виде ребер, то отображать ребра на холсте
								creationMethod: HyperSphere.edgesCreationMethod.Random,

							} : settings.edges,
							projectParams: { scene: classSettings.projectParams.scene, },
							r: r != undefined ? r : this.r,
							debug: classSettings.debug,
							settings: {

								noGetMaxPairsFloat32Length: true,
								object: {

									name: settings.object.name,
									color: settings.object.color,
									geometry: {

										MAX_POINTS: settings.object.geometry.MAX_POINTS,
										angles: settings.object.geometry.angles,
										opacity: settings.object.geometry.opacity,
										indices: {

											edges: settings.object.geometry.indices.edges,

										}

									}

								}

							},

						});

				}
				const intersection = (parent) => {

					{//hide userData
						
						const userData = this.object3D.userData;
						userData.player = userData.player || {};//for ND
						userData.player.boArrayFuncs = false;//не создавать массив userData.player.arrayFuncs потому что точки объекта буду получать из this.object3D.geometry.attributes.position
						userData.player.arrayFuncs = new Proxy([], {

							get: (arrayFuncs, name) => {

								const verticeId = parseInt(name);
								if (!isNaN(verticeId)) {

									const position = this.object3D.geometry.attributes.position;
									return (
										position.itemSize === 4 ?
											new THREE.Vector4() :
											position.itemSize === 3 ?
												new THREE.Vector3() :
												undefined//console.error(sHyperSphere + ': get arrayFuncs item failed! Invalid position.itemSize = ' + position.itemSize)
									).fromBufferAttribute(position, verticeId);
									
								}
								return arrayFuncs[name];
								
							},
							
						});
						
					}
					if (!classSettings.intersection) return;

					if (classSettings.intersection.position === undefined) classSettings.intersection.position = 0;
					const mesh = this.intersection(classSettings.intersection.color === undefined ? "lightgray" ://0x0000FF : //blue
						classSettings.intersection.color, scene);

					//Localization

					const lang = {

						intersector: 'Intersector',

					};

					switch (options.getLanguageCode()) {

						case 'ru'://Russian language

							lang.intersector = 'Сечение';

							break;

					}
					mesh.name = lang.intersector;
					parent.add(mesh);
					if (options.guiSelectPoint) options.guiSelectPoint.addMesh(mesh);

				},
					guiSelectPoint = settings.options.guiSelectPoint,
					gui = (object) => {

						const anglesDefault = [];
						object.userData.gui = {

							get isLocalPositionReadOnly() { return true; },
							get hyperSphere() { return _this; },
							setValues: (verticeId, anglesCur) => {

								//пользователь выбрал вершину

								verticeId = parseInt(verticeId);

								let boPushDefaultAngles = true;
								if (verticeId != (aAngleControls.verticeId + (settings.guiPoints ? settings.guiPoints.timeId : 0) * settings.object.geometry.angles.length))
									anglesDefault.length = 0;
								else boPushDefaultAngles = false;//Пользователь отредактировал угол в gui. Не надо изменять anglesDefault
								
								if (!anglesCur) anglesCur = settings.object.geometry.angles;
								const verticeAngles = classSettings.overriddenProperties.verticeAngles(anglesCur, verticeId);

								for (let i = (aAngleControls.cEdges.__select.length - 1); i > 0; i--)
									aAngleControls.cEdges.__select.remove(i);
								_display(aAngleControls.fOppositeVertice.domElement, false);

								if (verticeAngles.edges) {

									const edges = settings.object.geometry.indices.edges;
									const timeVerticeId = settings.guiPoints ? settings.guiPoints.getVerticeId(parseInt(verticeId)) : verticeId;
									verticeAngles.edges.forEach(edgeId => {

										const opt = document.createElement('option'),
											edge = edges[edgeId];
										opt.innerHTML = '(' + edgeId + ') ' + timeVerticeId + ', ' + (
											edge[0] === timeVerticeId ?
												edge[1] : edge[1] === timeVerticeId ?
													edge[0] :
													console.error(sHyperSphere + ': Vertice edges GUI. Invalid edge vertices: ' + edge)
										);
										opt.setAttribute('value', edgeId);
										aAngleControls.cEdges.__select.appendChild(opt);

									});

									//Не нужно показывать список ребер, выреление ребер и среднюю вершину для этой вершины если у вершины нет ребер
									//У вершины нет ребер если пользователь убрал галочку в 'Ребра' в настройках гиперсферы
									const boDisplay = verticeAngles.edges.length === 0 ? false : true;
									_display(aAngleControls.cEdges.domElement.parentElement.parentElement, boDisplay);
									_display(aAngleControls.cHighlightEdges.domElement.parentElement.parentElement, boDisplay);
									if (aAngleControls.cMiddleVertice) _display(aAngleControls.cMiddleVertice.domElement.parentElement.parentElement, boDisplay);

								}

								aAngleControls.verticeId = settings.guiPoints && (settings.guiPoints.verticeId != undefined) ? classSettings.settings.guiPoints.verticeId : verticeId;

								//Если не выполнить эту операцию, то я не смогу увидеть плоскости во вселенной при timeId > 0
								//Что бы посмотреть плоскости, надо выбрать точку и затем выбрать "Локальная позиция точки/Дополнительно/Плоскости"
								const timeId = settings.guiPoints ?
									settings.guiPoints.timeId === undefined ?
										settings.options.player.getTimeId() :
										settings.guiPoints.timeId :
									0;
								if(settings.object.geometry.angles === undefined) console.error(sHyperSphere + ': Invalid parameters.');

//								aAngleControls.verticeId = aAngleControls.verticeId - timeId * settings.object.geometry.angles.length;

								//если оставить эту линию то если угол выходит за пределы допустимого,
								//то этот угол автоматически возвращается в пределы допустимого с помощью органа управления gui
								//Но это не отображается на изображении гиперсферы
								//_this.isUpdate = false;

								for (let i = 0; i < verticeAngles.length; i++) {

									const angle = verticeAngles[i], cAngle = aAngleControls[i], min = cAngle.__min, max = cAngle.__max;

									//Не изменять позицию вершины когда устанавливаются углы вершины потому
									//что вычисление позиции вершины в зависимости от ее углов приводит к небольшим погрешностям,
									//которые приводят к повлению ошибки
									//Для проверки закоментитвать строку ниже.
									//Открыть http://localhost/anhr/commonNodeJS/master/HyperSphere/Examples/hyperSphere.html
									//Сделать один шаг проигрывателя →
									//Выбрать вершину 3
									//Сделать один шаг проигрывателя →
									//Появится ошибка:
									//HyperSphere: Invalid vertice[2] sum = 0.999078566893569. r = 1
									cAngle.boSetPosition = false;
									
									cAngle.setValue(angle);
									delete cAngle.boSetPosition;
									
									if ((angle < min) || (angle > max)) {

										//Localization

										const lang = {

											error: '%n = %s  of the %v vertice is out of range from %min to %max',

										};

										switch (options.getLanguageCode()) {

											case 'ru'://Russian language

												lang.error = '%n = %s вершины %v выходит из допустимого диапазона от %min до %max';

												break;

										}

										const sError = lang.error.replace('%s', angle).
											replace('%n', cAngle.__li.querySelector(".property-name").innerHTML).
											replace('%v', verticeId).
											replace('%min', min).
											replace('%max', max);
										console.error(sError);

									}
									if (boPushDefaultAngles) anglesDefault.push(angle);

								}

								//поменять aAngleControls.cRadius только когда сменился номер вершины или идентификатор времени
								if (aAngleControls.cRadius.object.verticeId != aAngleControls.verticeId)
									aAngleControls.cRadius.setValue(settings.bufferGeometry.userData.position[verticeId].radius);

							},
							reset: (verticeId) => {

								const resetControl = (control) => {

									if (!control) return;
									const boValue = control.getValue();
									control.setValue(false);
									if ((verticeId != -1) && boValue) control.setValue(boValue);

								};
								resetControl(aAngleControls.cHighlightEdges);
								resetControl(aAngleControls.cMiddleVertice);
								resetControl(aAngleControls.cPlanes);

								if (aAngleControls.removeCross) aAngleControls.removeCross();
								if (aAngleControls.removeArc) aAngleControls.removeArc();

							},
							addControllers: (fParent, readOnly) => {

								settings.options.guiSelectPoint.setReadOnlyPosition(true);
								const geometry = settings.object.geometry,
									position = geometry.position,
									edges = geometry.indices.edges,
									dat = three.dat,
									fAdvansed = fParent.addFolder(lang.advansed),
									arcColor = 'magenta';
;

								//Angles

								const createAnglesControls = (fParent, aAngleControls, anglesDefault) => {

									const fAngles = fParent.addFolder(lang.angles);
									dat.folderNameAndTitle(fAngles, lang.angles, lang.anglesTitle);
									for (let angleId = 0; angleId < (_this.dimension - 1); angleId++) {

										const angles = settings.object.geometry.angles,
											range = angles.ranges[angleId],
											cAngle = fAngles.add({ angle: 0, }, 'angle', range.min, range.max, 2 * π / 360).onChange((angle) => {

												if (cAngle.boSetPosition === false) return;
//												const guiPoints = _this.object().userData.myObject.guiPoints;
												const guiPoints = _this.object3D.userData.myObject.guiPoints;
//												guiPoints.verticeId = undefined;
												guiPoints.verticeId = aAngleControls.verticeId;
												const verticeAngles = classSettings.overriddenProperties.verticeAngles(guiPoints.timeAngles || angles, aAngleControls.verticeId);
												if (verticeAngles[angleId] === angle) return;
												verticeAngles[angleId] = angle;
//												const verticeId = aAngleControls.verticeId;

												_this.setPositionAttributeFromPoint(aAngleControls.verticeId,
													classSettings.utils ? classSettings.utils.polarToCartesian(verticeAngles, classSettings.overriddenProperties.rTime()) : undefined,
													guiPoints.timeId);
//												aAngleControls.verticeId = verticeId;
												
												_this.boChangeAngle = true;//Не надо удалять облако случайных вершин когда меняется угол противоположной вершины. Вместо этого надо пересчитать облако случайных вершин.
												_this.update(aAngleControls.verticeId, angleId, guiPoints.timeId);
												_this.boChangeAngle = undefined;
	
											});
										dat.controllerNameAndTitle(cAngle, this.axisName(angleId));

										aAngleControls.push(cAngle); 

									}

									//Restore default angles.
									const cRestoreDefaultAngles = fAngles.add({

										defaultF: () => {
											
											aAngleControls.forEach((cAngle, i) => cAngle.setValue(anglesDefault[i]));
											settings.options.guiSelectPoint.update(true);
										
										},

									}, 'defaultF');
									dat.controllerNameAndTitle(cRestoreDefaultAngles, lang.defaultButton, lang.defaultAnglesTitle);

									return fAngles;

								}
								createAnglesControls(fAdvansed, aAngleControls, anglesDefault);

//								const min = this.r != 0 ? options.playerOptions.min : 0,
								const min = 0,
									max = options.playerOptions.max != null ? options.playerOptions.max : this.r != 0 ? this.r : 1;
								aAngleControls.cRadius = fAdvansed.add(
									{
										verticeRadius: classSettings.overriddenProperties.rTime(),
									},
									'verticeRadius',
									min, max, (max - min)/10000).
									onChange((verticeRadius) => {
										const object = aAngleControls.cRadius.object;
										object.verticeId = aAngleControls.verticeId;//во время обновления органов управления не нужно изменять aAngleControls.cRadius, если не изменился номер вершины
										if (
											readOnly.isReadOnlyController(aAngleControls.cRadius)
										) return;
										const guiPoints = _this.object3D.userData.myObject.guiPoints, timeId = guiPoints.timeId;
										const positionId = (timeId ? settings.object.geometry.angles.length * timeId : 0) + aAngleControls.verticeId;
										settings.bufferGeometry.userData.position[positionId].radius = verticeRadius;
										_this.update(aAngleControls.verticeId, undefined, guiPoints.timeId);
									});
								dat.controllerNameAndTitle(aAngleControls.cRadius, lang.radius, lang.radiusTitle);
//								readOnly.readOnlyEl(aAngleControls.cRadius, true);
									
								//Edges

								aAngleControls.cEdges = fAdvansed.add({ Edges: lang.notSelected }, 'Edges', { [lang.notSelected]: -1 }).onChange((edgeId) => {

									edgeId = parseInt(edgeId);
									_display(aAngleControls.fOppositeVertice.domElement, edgeId === -1 ? false : true);
									aAngleControls.removeArc = () => {

										if (aAngleControls.arc && aAngleControls.arc.removeHyperSphere) aAngleControls.arc.removeHyperSphere();
										aAngleControls.arc = undefined;

									}
									aAngleControls.removeCross = () => {

										if (aAngleControls.cross) classSettings.projectParams.scene.remove(aAngleControls.cross);
										aAngleControls.cross = undefined;

									}
									let boTransparent;
									if (edgeId === -1) {

										aAngleControls.removeCross();
										aAngleControls.removeArc();
										aEdgeAngleControls.verticeId = undefined;
										boTransparent = false;

									} else {

										const sChangeVerticeEdge = ': Change vertice edge. ',
											edge = edges[edgeId],
											oppositeVerticeId = edge[0] === aAngleControls.verticeId ? edge[1] : edge[1] === aAngleControls.verticeId ? edge[0] : console.error(sHyperSphere + sChangeVerticeEdge + 'Invalid edge vertices: ' + edge),
											oppositeVertice = position[oppositeVerticeId],
											oppositeVerticeAngles = oppositeVertice.angles;
										if (oppositeVerticeAngles.length != aEdgeAngleControls.length) console.error(sHyperSphere + sChangeVerticeEdge + 'Invalid opposite vertice angles length = ' + oppositeVerticeAngles.length);
										aEdgeAngleControls.verticeId = oppositeVerticeId;
										edgeAnglesDefault.length = 0;
										for (let i = 0; i < oppositeVerticeAngles.length; i++) {

											const angle = oppositeVerticeAngles[i],
												cAngle = aEdgeAngleControls[i];
											cAngle.boSetPosition = false;
											cAngle.setValue(angle);
											delete cAngle.boSetPosition;
											edgeAnglesDefault.push(angle);

										}

										//рисуем крестик на противоположной вершине выбранного ребра
										aAngleControls.removeCross();
										vertices.length = 0;
										if (settings.guiPoints) settings.bufferGeometry.userData.selectedTimeId = settings.guiPoints.timeId;
										const crossSize = 0.05;
										pushVertice([0, 0, crossSize]);
										pushVertice([0, 0, -crossSize]);
										pushVertice([-crossSize, -crossSize, 0]);
										pushVertice([crossSize, crossSize, 0]);
										pushVertice([crossSize, -crossSize, 0]);
										pushVertice([-crossSize, crossSize, 0]);
										aAngleControls.cross = addObject2Scene(vertices, 'white');
										aAngleControls.cross.position.copy(oppositeVertice);
										if (aAngleControls.cross.position.z === undefined) aAngleControls.cross.position.z = 0;
										aAngleControls.oppositeVerticeId = oppositeVerticeId;
										aAngleControls.MAX_POINTS = 1 + 2 * 2 * 2 * 2;// * 2 * 2 * 2;//17;//количество вершин дуги когда угол между крайними вершинами дуги 180 градусов. https://stackoverflow.com/questions/31399856/drawing-a-line-with-three-js-dynamically/31411794#31411794

										//Create arc between edge's vertices i.e between vertice and opposite vertice.
										aAngleControls.createArc = () => {

											const arcAngles = [],//массив вершин в полярной системе координат, которые образуют дугу
												vertice = position[aAngleControls.verticeId];
											
											let verticeId = 0;
											//если не копировать каждый угол в отделности, то в новой вершине останутся старые ребра
											const copyVertice = (vertice) => {

													const verticeAngles = _this.vertice2angles(vertice)
													if (aAngleControls.arc) {

														const angles = aAngleControls.arc.classSettings.settings.object.geometry.angles;
														if (angles.length > verticeId) {
															
															angles[verticeId] = verticeAngles;
															aAngleControls.arc.object3D.geometry.drawRange.type = this.bufferGeometry.drawRange.types.edges;//строка выше портит drawRange.type
															verticeId++;

														} else console.error(sHyperSphere + ': Create arc. Invalid verticeId = ' + verticeId);

													} else arcAngles.push(verticeAngles);

												},
												arcVerticesCount = 2,
												d = π / arcVerticesCount,
												cd = 1 / Math.sin(d),//Поправка для координат вершин что бы они равномерно располагались по дуге
												//дуга между вершинами
												arcTo = (verticeTo, vertice) => {
				
													//Calculate the arc length between two points over a hyper-sphere
													//Reference: https://www.physicsforums.com/threads/calculate-the-arc-length-between-two-points-over-a-hyper-sphere.658661/post-4196208
													const a = vertice, b = verticeTo, R = 1, acos = Math.acos;
													let ab = 0;//dot product
													for (let i = 0; i < a.length; i++) ab += a[i] * b[i];
													const arcValue = R * acos(ab / (R * R));
													return arcValue;
				
												},
												distance = arcTo(oppositeVertice, vertice),
												arcCount = distance * (aAngleControls.MAX_POINTS - 1) / π;
											//Не получилось равномерно разделить дугу на части.
											//Если начало и конец дуги расположены напротив друг друга на окружности или на сфере или на 4D hypersphere
											//то все вершины стягиваются к началу и концу дуги за исключением вершины, расположенной посередине дуги
											//Поэтому вершины на дуге получаю путем деления дуги на пополам. Полученные половинки снова делю пополам и т.д.
											let maxLevel = 1;//на сколько частей делить дугу.
											//если maxLevel = 1 то дуга делится на 2 части с одной вершиной посередине
											//если maxLevel = 2 то дуга делится на 4 части с тремя вершинами посередине
											//если maxLevel = 3 то дуга делится на 8 частей с 7 вершинами посередине
											//Таким образом дугу можно разделит только на 2 в степени maxLevel частей
											let count = 2;
											while (count <= arcCount) {

												count *= 2;
												maxLevel++;

											}
											let level = 1;//текущий уровень деления дуги
											copyVertice(vertice);
											let i = 0;
											let halfArcParams = { vertice: vertice, oppositeVertice: oppositeVertice, level: level };
											if (aAngleControls.progressBar) aAngleControls.progressBar.boStop = true;
											aAngleControls.progressBar = new ProgressBar(
												undefined,//settings.options.renderer.domElement.parentElement,
												(progressBar, index, callback) => {

													if (progressBar.boStop) {

														//Этот процес вычисления дуги нужно остановить потому что начался другой процесс вычисления дуги
														progressBar.remove();
														return;

													}

													progressBar.value = i;
													i++;

													//делить дугу на две части

													if (callback) halfArcParams = callback;
													const vertice = halfArcParams.vertice,
														oppositeVertice = halfArcParams.oppositeVertice;
													let level = halfArcParams.level;

													const arcVerticeStep = [];//Шаги, с которым изменяются углы при построении дуги в полярной системе координат
													for (let k = 0; k < vertice.length; k++)
														arcVerticeStep.push((oppositeVertice[k] - vertice[k]) / arcVerticesCount);
													const arcVerice = [];//Координаты вершины в полярной системе координат
													for (let j = 0; j < vertice.length; j++) arcVerice.push(vertice[j] + arcVerticeStep[j] * cd);
													level++;
													if (level <= maxLevel) {

														//если не делать это преобразование,
														//то когда начало и конец дуги находятся на противоположных концах гиперсферы,
														//средняя точка попадает в центр окружности или сферы или гиперсферы,
														//а это находится вне гиперсферы.
														//В этом случае все вершины дуги, кроме средней вершины, стягиваются к началу или концу дуги.
														const halfVertice = _this.angles2Vertice(_this.vertice2angles(arcVerice));

														progressBar.step({

															vertice: vertice, oppositeVertice: halfVertice, level: level,
															next: { vertice: halfVertice, oppositeVertice: oppositeVertice, level: level, next: halfArcParams.next }

														});

													} else {

														if (halfArcParams.next)
															progressBar.step(halfArcParams.next);
														copyVertice(arcVerice);
														copyVertice(oppositeVertice);
														if (!halfArcParams.next) {

															if (aAngleControls.arc) {

																const arc = aAngleControls.arc, geometry = arc.object3D.geometry;
																if (geometry.attributes.position.count < verticeId) console.error(sHyperSphere + '.aAngleControls.createArc: Invalid geometry.attributes.position.count = ' + geometry.attributes.position.count);
																if (arc.isDisplayEdges()) geometry.setDrawRange(0, verticeId * 2 - 1);//Кличество ребер
																else {

																	geometry.setDrawRange(0, verticeId);

																}
																//if (classSettings.debug) console.log(' maxLevel = ' + maxLevel + ' position.count = ' + aAngleControls.arc.object3D.geometry.attributes.position.count + ' drawRange.count = ' + arc.object3D.geometry.drawRange.count + ' Vertices count = ' + verticeId);
																geometry.attributes.position.needsUpdate = true;
																geometry.attributes.color.needsUpdate = true;

															} else {

																if (this.child) this.child.arc(aAngleControls, lang, arcAngles);
																else {
																	
																	const arcEdges = [];
																	for (let i = 0; i < (aAngleControls.MAX_POINTS - 1); i++) arcEdges.push([i, i + 1]);
																	const palette = classSettings.settings.options.palette;
																	aAngleControls.arc = this.line({
																	
																		cookieName: 'arc',//если не задать cookieName, то настройки дуги будут браться из настроек гиперсферы
																		//edges: false,
																		randomArc: classSettings.randomArc,
																		object: {
																	
																			name: lang.arc,
																			color: arcColor,
																			geometry: {
																	
																				MAX_POINTS: aAngleControls.MAX_POINTS,
																				angles: arcAngles,
																				//opacity: 0.3,
																				indices: {
																	
																					edges: arcEdges,
																	
																				}
																	
																			}
																	
																		},
																	
																	});
																	classSettings.settings.options.setPalette(palette);//если не восстанавливать палитру после создания дуги, то будет неверно отображаться цвет точек Random Cloud когда меняется координата одной из противоположных вершин на странице hyperSphere.html

																}

															}
															progressBar.remove();
															aAngleControls.progressBar = undefined;

														}

													}

												}, {

												sTitle: 'Long time iteration process',
												max: maxLevel * maxLevel - 2,

											});

										}
										aAngleControls.createArc();
										boTransparent = true;

									}
									_this.opacity(boTransparent);


								});
								aAngleControls.cEdges.__select[0].selected = true;
								dat.controllerNameAndTitle(aAngleControls.cEdges, lang.edges, lang.edgesTitle);
								const aEdgeAngleControls = [], edgeAnglesDefault = [];
								aAngleControls.fOppositeVertice = fAdvansed.addFolder(lang.oppositeVertice);
								_display(aAngleControls.fOppositeVertice.domElement, false);
								createAnglesControls(aAngleControls.fOppositeVertice, aEdgeAngleControls, edgeAnglesDefault);

								const itemSize = this.bufferGeometry.attributes.position.itemSize,
									vertices = [],
									pushVertice = (vertice) => {

										vertice.forEach(axis => vertices.push(axis))
										for (let i = vertice.length; i < itemSize; i++) vertices.push(0);

										//Каждая вершина должна иметь не меньше 3 координат что бы не поучить ошибку:
										//THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values. 
										for (let i = 0; i < (3 - itemSize); i++) vertices.push(0);

									},
									addObject2Scene = (vertices, color) => {

										const buffer = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), itemSize > 3 ? itemSize : 3)),
											lineSegments = new THREE.LineSegments(buffer, new THREE.LineBasicMaterial({ color: color, }));
										classSettings.projectParams.scene.add(lineSegments);
										return lineSegments;

									}

								//highlight edges Подсветить ребра для этой вершины

								let oppositeVerticeEdges;
								aAngleControls.cHighlightEdges = fAdvansed.add({ boHighlightEdges: false }, 'boHighlightEdges').onChange((boHighlightEdges) => {

									_this.opacity(boHighlightEdges);
									if (boHighlightEdges) {

										const verticeId = aAngleControls.verticeId,
											angles = position.angles[verticeId];
										vertices.length = 0;
										angles.edges.forEach(edgeId => {

											const edge = geometry.indices.edges[edgeId];
											edge.forEach(edgeVerticeId => { pushVertice(position[edgeVerticeId]); });

										});
										oppositeVerticeEdges = addObject2Scene(vertices, 'white');

									} else {

										if (oppositeVerticeEdges) classSettings.projectParams.scene.remove(oppositeVerticeEdges);
										oppositeVerticeEdges = undefined;

									}

								});
								dat.controllerNameAndTitle(aAngleControls.cHighlightEdges, lang.highlightEdges, lang.highlightEdgesTitle);

								/*
								//Middle vertice

								const fMiddleVertice = fAdvansed.addFolder(lang.middleVertice)

								{

									let randomMiddleVertice = classSettings.randomMiddleVertice;
									Object.defineProperty(classSettings, 'randomMiddleVertice', {
							
										get: () => { return randomMiddleVertice; },
										set: (randomMiddleVerticeNew) => {
							
											if (randomMiddleVertice === randomMiddleVerticeNew) return true;
											randomMiddleVertice = randomMiddleVerticeNew;
											aAngleControls.cMiddleVertice.setValue(false);
											aAngleControls.cMiddleVertice.setValue(true);
											return true;
							
										},
							
									});
									
								}
								if (classSettings.randomArc != true) {//classSettings.randomMiddleVertice не влияет на работу когда lassSettings.randomArc = true. Другими словами когда надо нарисовать облако случайных средних вершин, среднюю вершину я рисую не случайную
									
									aAngleControls.cRandomMiddleVertice = fMiddleVertice.add(classSettings, 'randomMiddleVertice');
									dat.controllerNameAndTitle(aAngleControls.cRandomMiddleVertice, lang.randomMiddleVertice, lang.randomMiddleVerticeTitle);

								}
								
								let middleVerticeEdges, randomMiddleVerticeOld;
								aAngleControls.cMiddleVertice = fMiddleVertice.add({ boMiddleVertice: false }, 'boMiddleVertice').onChange((boMiddleVertice) => {

									if(randomMiddleVerticeOld != undefined) return;//Предотвращаем переполнение стека когда создаем облако случайных средних точек. Потому что при изменении classSettings.randomMiddleVertice изменяется згачение aAngleControls.cMiddleVertice. Смотри Object.defineProperty(classSettings, 'randomMiddleVertice...)
									
									_this.opacity(boMiddleVertice);
									const verticeId = aAngleControls.verticeId,
										angles = verticeId != undefined ? classSettings.overriddenProperties.position0.angles[verticeId] : undefined;
									if (boMiddleVertice) {

										const oppositeVerticesId = angles.oppositeVerticesId,
											settings = classSettings.settings,
											timeId = settings.guiPoints ? settings.guiPoints.timeId : options.player.getTimeId();
										if (classSettings.randomArc) {

											//Создаем облако случайных средних точек 
											randomMiddleVerticeOld = classSettings.randomMiddleVertice;
											classSettings.randomMiddleVertice = false;//Среднюю вершину вычисляем не случайно

										}
										const middleVerticeAngles = angles.middleVertice(oppositeVerticesId, timeId + 1, false, true),
											middleVertice = _this.angles2Vertice(middleVerticeAngles, timeId);
										if (randomMiddleVerticeOld != undefined) {
											
											classSettings.randomMiddleVertice = randomMiddleVerticeOld;
											randomMiddleVerticeOld = undefined;

										}

											
										const userData = settings.bufferGeometry.userData;
										
										userData.selectedTimeId = timeId;//Для корректной работы position[oppositeVerticeId] когда во вселенной пользователь выбрал вершину не на последнем времени проигрывателя.
										//Для проверки открыть http://localhost/anhr/universe/main/hyperSphere/Examples/
										//Сделать два шага проигрывателя, нажав →
										//Выбрать вершину не на последнем шаге проигрывателя
										//Вычислить средее значение вершины, пометив пункт "Средняя"
										
										vertices.length = 0;
										oppositeVerticesId.forEach(oppositeVerticeId => {

											pushVertice(middleVertice);
											pushVertice(position[oppositeVerticeId]);

										});
										delete userData.selectedTimeId;
										middleVerticeEdges = addObject2Scene(vertices, middleVerticeColor);

									} else {

										if (middleVerticeEdges) classSettings.projectParams.scene.remove(middleVerticeEdges);
										middleVerticeEdges = undefined;

										if (
											_this.hsRandomVertice &&
											!_this.boChangeAngle//сейчас меняется угол противоположной вершины. Нужно изменить облако случайных вершин, вместо того, что бы удалять его, а потом снова создавать
										) {

											_this.hsRandomVertice.removeHyperSphere();
											_this.hsRandomVertice = undefined;
											delete _this.randomVertice;

										}
										
									}

								});
								dat.controllerNameAndTitle(aAngleControls.cMiddleVertice, lang.middleVertice, lang.middleVerticeTitle);
								*/
								if (_this.randomVertice) _display(fMiddleVertice.domElement, false);//Выполнен шаг проигрывателя в ходе которго был создан _this.randomVertice с количеством вершин равным 1. В этом случае облако случайных вершин будет состоять из одной вершины. Пытался исправить но не получилось. Поэтому сейчас нельзя создавать облако случайных вершин после выполения шага проигрывателя.

								//Planes of rotation of angles.

								aAngleControls.cPlanes = fAdvansed.add({ boPlanes: false }, 'boPlanes').onChange((boPlanes) => {

									if (!boPlanes) {

										if (aAngleControls.planes) aAngleControls.planes.forEach((plane) => plane.removeHyperSphere())
										aAngleControls.planes = undefined;
										return;

									}

									const vertice = geometry.playerPosition[classSettings.settings.guiPoints.timeId].angles[aAngleControls.verticeId],
//									const vertice = settings.bufferGeometry.userData.position[aAngleControls.verticeId],
										longitudeId = this.dimension - 2, latitudeId = longitudeId - 1, altitudeId = latitudeId - 1;
									const planeGeometry = (verticeAngleId, planeAngles) => {

										const plane = aAngleControls.planes ? aAngleControls.planes[verticeAngleId] : undefined;
										planeAngles = planeAngles || plane.classSettings.settings.object.geometry.angles;
										let planeVerticeId = 0;

										let start, stop;
										switch (verticeAngleId) {

											case latitudeId:
											case longitudeId:
												start = -π; stop = π;
												break;
											case altitudeId:
												const altitudeRange = settings.object.geometry.angles.ranges[verticeAngleId];
												start = altitudeRange.min; stop = altitudeRange.max;
												break;
											default: console.error(sHyperSphere + ': Planes of rotation of angles. Invalid verticeAngleId = ' + verticeAngleId);

										}
										for (let i = start; i <= stop; i = i + (π / 20)) {

											const planeAngle = [];
//											const vertice = position.angles[aAngleControls.verticeId];
											for (let verticeAngleId = 0; verticeAngleId < vertice.length; verticeAngleId++) planeAngle.push(vertice[verticeAngleId]);
											planeAngle[verticeAngleId] = i;

											//if (this.classSettings.debug) console.log(sHyperSphere + ': ' + settings.object.geometry.angles.ranges[verticeAngleId].angleName + '. VerticeId = ' + planeAngles.length);
//											planeAngles[planeVerticeId++] = this.normalizeVerticeAngles(planeAngle);
											planeAngles[planeVerticeId++] = this.Vertice(planeAngle);

										}
//										if (plane) plane.object().geometry.attributes.position.needsUpdate = true;
										if (plane) plane.object3D.geometry.attributes.position.needsUpdate = true;

									}
									for (let verticeAngleId = 0; verticeAngleId < vertice.length; verticeAngleId++) {

										const planeAngles = [], angleName = settings.object.geometry.angles.ranges[verticeAngleId].angleName;
										planeGeometry(verticeAngleId, planeAngles);
										const planeEdges = [];
										for (let i = 0; i < (planeAngles.length - 1); i++) planeEdges.push([i, i + 1]);
										if (!aAngleControls.planes) {

											aAngleControls.planes = [];
											aAngleControls.planes.update = (changedAngleId) => { this.planesGeometry(changedAngleId, aAngleControls, planeGeometry, longitudeId); }

										}

										//radius
										const timeIdOld = settings.bufferGeometry.userData.timeId;
										settings.bufferGeometry.userData.timeId = settings.guiPoints.timeId;
										const radius = settings.bufferGeometry.userData.position[aAngleControls.verticeId].radius;
										settings.bufferGeometry.userData.timeId = timeIdOld;
										
										aAngleControls.planes[verticeAngleId] = this.line({
												cookieName: 'plane_' + verticeAngleId,//если не задать cookieName, то настройки дуги будут браться из настроек гиперсферы
												object: {
	
													name: angleName,
													color: 'white',
													geometry: {
	
														angles: planeAngles,
														opacity: 0.3,
														indices: { edges: planeEdges, }
	
													}
	
												},
	
											},
//											position.angles.player.t
											radius,
										);
										const plane = aAngleControls.planes[verticeAngleId];
										plane.opacity();

									}

								});
								dat.controllerNameAndTitle(aAngleControls.cPlanes, lang.planes, lang.planesTitle);

								//random cloud.

								aAngleControls.fRandomCloud = fAdvansed.addFolder(lang.randomCloud);
								dat.folderNameAndTitle(aAngleControls.fRandomCloud, lang.randomCloud, lang.randomCloudTitle);
								
								const cSigma = aAngleControls.fRandomCloud.add(classSettings.compute.config, 'SIGMA', 0, 1, 0.001);
								dat.controllerNameAndTitle(cSigma, lang.sigma, lang.sigmaTitle);
								
								//коэффициент однородности. Насколько равномерно облако случайных вершин распределено по гиперсфере
								const cUniformityCoefficient = aAngleControls.fRandomCloud.add({uniformity: '0|0'}, 'uniformity');
								cUniformityCoefficient.domElement.querySelector('input').readOnly = true;
								dat.controllerNameAndTitle(cUniformityCoefficient, lang.uniformity, lang.uniformityTitle);
								
								// Находим элемент заголовка папки в DOM
								const folderTitle = aAngleControls.fRandomCloud.domElement.querySelector('.title');
								folderTitle.addEventListener('click', () => {
									const geometry = settings.object.geometry;
									// Проверяем свойство .closed, чтобы понять, открылась папка или закрылась
									// Важно: в момент клика состояние .closed меняется не сразу, 
									// поэтому проверяем инвертированное значение либо ставим минимальный setTimeout
									setTimeout(() => {
										if (!aAngleControls.fRandomCloud.closed) {
											const bufferGeometry = settings.bufferGeometry;
											const timeIdOld = bufferGeometry.userData.timeId;
											bufferGeometry.userData.timeId = settings.guiPoints.timeId;
											const vertice = bufferGeometry.userData.position[aAngleControls.verticeId];
											bufferGeometry.userData.timeId = timeIdOld;
											const positionId = settings.object.geometry.angles.length * settings.guiPoints.timeId + aAngleControls.verticeId;
											const verticesCount = 100;
											const r = bufferGeometry.userData.position[positionId].radius;
											// p1, p2 — это объекты/массивы декартовых координат вершин
											function arcLengthHyperSphere(p1, p2 = vertice) {
											    // 1. Вычисляем скалярное произведение
											    let dotProduct = 0;
											    for (let i = 0; i < p1.length; i++) {
											        dotProduct += p1[i] * p2[i];
											    }
											
											    // 2. Вычисляем косинус угла и ограничиваем его диапазоном [-1, 1]
											    let cosTheta = dotProduct / (r * r);
											    cosTheta = Math.max(-1, Math.min(1, cosTheta));
											
											    // 3. Находим угол в радианах
											    const theta = Math.acos(cosTheta);
											
											    // 4. Возвращаем длину дуги для гиперсферы единичного радиуса
											    return theta;// * r;
											}

											//debug
											/**
											 * Вычисляет антиподальную точку для окружности (2D), сферы (3D) или гиперсферы (4D).
											 *
											 * @param {Object} angles - Объект с углами в радианах
											 * @param {number} angles.longitude - Угол в диапазоне [-π, π] (обязателен для всех размерностей)
											 * @param {number} [angles.latitude] - Широта в диапазоне [-π/2, π/2] (для 3D и 4D)
											 * @param {number} [angles.altitude] - Высота в диапазоне [0, π] (только для 4D)
											 * @returns {Object} Координаты антиподальной точки с тем же набором полей
											 */
											/*
											function getAntipodalPoint({ longitude, latitude, altitude }) {
											  // 1. Для окружности, сферы и гиперсферы: сдвигаем долготу на π в пределах [-π, π]
											  let newLongitude = longitude + Math.PI;
											  if (newLongitude > Math.PI) {
											    newLongitude -= 2 * Math.PI;
											  }
											
											  const result = { longitude: newLongitude };
											
											  // 2. Если передана широта (сфера 3D или гиперсфера 4D) — инвертируем её
											  if (latitude !== undefined) {
											    result.latitude = -latitude;
											  }
											
											  // 3. Если передана высота (гиперсфера 4D) — отражаем относительно π/2
											  if (altitude !== undefined) {
											    result.altitude = Math.PI - altitude;
											  }
											
											  return result;
											}
											
											// Пример использования:
											const point = {
											  latitude: Math.PI / 6,   // 30°
											  longitude: Math.PI / 2,  // 90°
											  altitude: Math.PI / 4    // 45°
											};
											const antipodal = getAntipodalPoint(point);
											console.log(antipodal);
											// { latitude: -0.523598..., longitude: -1.570796..., altitude: 2.356194... }
											const arc = arcLengthHyperSphere(classSettings.utils.polarToCartesian(getAntipodalPoint(classSettings.utils.cartesianToPolar(vertice)), r));
											*/

											const aNoiseAngles = [];
											
											//коэффициент однородности распределения вершин в облаке случайных вершин.
											class UniformityCoefficient {
												constructor () {
													let middleArc = 0;//сумма расстояний между vertice и вершинами облака случайных вершин деленное на количество вершин в олаке verticesCount
																//для гиперсферы радиусом 1
																//middleArc стремится к π когда вершины в облаке равномерно распределены по гиперсфере
		
													//Вычисляем, сколько вершин в облаке близко и далеко от vertice
													let shortCount = 0;//количество вершин в облаке, расттояние до которых от vertice меньше π
													let longCount = 0;//количество вершин в облаке, расттояние до которых от vertice больше π
													//Если shortCount приблизительно равно longCount, то вершины в облаке расположены равномерно по гиперсфере.
													this.addVertice = (position) => {
														const arc = arcLengthHyperSphere(position);
														if(arc < π / 2) shortCount++; else longCount++;
														middleArc += arc;
													};
													this.displayResult = () => {
														middleArc = middleArc / verticesCount;
														cUniformityCoefficient.setValue(shortCount + '|' + longCount);
	//console.log('middleArc = ' + middleArc + '. shortCount = ' + shortCount + '. longCount = ' + longCount);
													};
												}
											}

											const uniformityCoefficient = new UniformityCoefficient();
											for(let i = 0; i < verticesCount; i++) {
												const verticeAngles = this.addNoiseAngles(vertice, classSettings.compute.config.SIGMA);
												aNoiseAngles.push(verticeAngles);
/*												
												const arc = arcLengthHyperSphere(classSettings.utils.polarToCartesian(verticeAngles, r));
												if(arc < π / 2) shortCount++; else longCount++;
												middleArc += arc;
*/
												uniformityCoefficient.addVertice(classSettings.utils.polarToCartesian(verticeAngles, r));
											}
/*									
//											middleArc = middleArc / (verticesCount  * r);
											middleArc = middleArc / verticesCount;
console.log('middleArc = ' + middleArc + '. shortCount = ' + shortCount + '. longCount = ' + longCount);
*/
											uniformityCoefficient.displayResult();
											
											const getPositions = () => {
												const sigma = classSettings.compute.config.SIGMA;
												const r = bufferGeometry.userData.position[positionId].radius;
/*												
												middleArc = 0;
												shortCount = 0; longCount = 0;
*/												
												const uniformityCoefficient = new UniformityCoefficient();
												for(let i = 0; i < verticesCount; i++) {
													const position = this.addNoisePoint(vertice, sigma, r);
													aAngleControls.cloud.setPositionAttributeFromPoint(i, position);
/*													
													const arc = arcLengthHyperSphere(position);
													if(arc < π / 2) shortCount++; else longCount++;
													middleArc += arc;
*/													
													uniformityCoefficient.addVertice(position);
												}
/*												
//												middleArc = middleArc / (verticesCount  * r);
												middleArc = middleArc / verticesCount;
console.log('middleArc = ' + middleArc + '. shortCount = ' + shortCount + '. longCount = ' + longCount);
*/
												uniformityCoefficient.displayResult();
												aAngleControls.cloud.bufferGeometry.attributes.position.needsUpdate = true;
											}
											cSigma.onChange((SIGMA) => { getPositions(); });
											const options = classSettings.settings.options;
											geometry.indices ||= {};
											geometry.indices.edges ||= false;
											aAngleControls.cloud = this.newHyperSphere(
												//Если не делать копию classSettings.settings.options, то изменится classSettings.settings.options.scales.w.min и max,
												//что приведет к неправильному цвету вершины в universe при ее ручном изменении
												{
						
													player: options.player,
													//playerOptions: options.playerOptions,
													getLanguageCode: options.getLanguageCode,
													guiSelectPoint: options.guiSelectPoint,
													renderer: options.renderer,
													palette: options.palette,
													setPalette: options.setPalette,
													scales: options.scales,
													eventListeners: options.eventListeners,
													point: { size: options.point.size, }
													
												},
												{
						
													cookieName: 'cloud',
													boRemove: false,
													boGui: false,
/*													
													edges: settings.edges === undefined ? {
						
														project: settings.randomArc ? false : true,//Если линия создается в виде ребер, то отображать ребра на холсте
														creationMethod: HyperSphere.edgesCreationMethod.Random,
						
													} : settings.edges,
*/													
													projectParams: { scene: classSettings.projectParams.scene, },
													r: vertice.radius,//Может не совпадать с this.r если пользователь вручную изменил радиус вершины
													debug: classSettings.debug,
													edges: false,
													settings: {
						
														noGetMaxPairsFloat32Length: true,
														object: {
						
															name: 'Cloud',
															color: 'purple',
															geometry: {
						
																angles: aNoiseAngles,
//																positions: getPositions(),
/*																
																opacity: settings.object.geometry.opacity,
																indices: {
						
																	edges: settings.object.geometry.indices.edges,
						
																}
*/																
															}
						
														}
						
													},
						
												});
											aAngleControls.cloud.update = () => {
												getPositions();
//												aAngleControls.cloud.setPositionAttributeFromPoints(getPositions());
											}
										} else {
											aAngleControls.cloud.removeHyperSphere();
											aAngleControls.cloud = undefined;
										}
									}, 0);
								});
						

								if (classSettings.onAddControllers) classSettings.onAddControllers(fAdvansed);
									
								return fAdvansed;

							},

						}

					};
				if ((classSettings.edges != false) && classSettings.edges.project) {

					if (myPoints) {

						myPoints.visible = false;
						if (options.eventListeners) options.eventListeners.removeParticle(myPoints);
						if (guiSelectPoint) {

							guiSelectPoint.removeMesh(myPoints, false);
							myPoints.children.forEach(child => guiSelectPoint.removeMesh(child, false));

						}

					}
					if (nd) {

						nd.object3D.visible = true;
						if (options.eventListeners) options.eventListeners.addParticle(nd.object3D);
						if (guiSelectPoint) {

							guiSelectPoint.addMesh(nd.object3D);
							nd.object3D.children.forEach(child => guiSelectPoint.addMesh(child));

						}

					} else {

						settings.scene = scene;
						if ((settings.object.geometry.indices.edges.length === 0)) this.pushEdges();
						else {

							if ((settings.object.geometry.position[0].length > 3) && (!settings.object.color)) settings.object.color = {};//Color of vertice from palette
							nd = new ND(this.dimension, settings);

							nd.guiPoints.searchNearestEdgeVerticeId = this.searchNearestEdgeVerticeId;

							nd.object3D.userData.raycaster = raycaster;
							
							params.center = params.center || {}
							nd.object3D.position.x = params.center.x || 0;
							nd.object3D.position.y = params.center.y || 0;
							nd.object3D.position.z = params.center.z || 0;

							gui(nd.object3D);

							intersection(nd.object3D);

							if (this.onSelectScene) this.onSelectScene();

						}

					}

				} else {

					if (nd) {

						nd.object3D.visible = false;
						if (options.eventListeners) options.eventListeners.removeParticle(nd.object3D);
						if (guiSelectPoint) {

							guiSelectPoint.removeMesh(nd.object3D);
							nd.object3D.children.forEach(child => guiSelectPoint.removeMesh(child, false));

						}

					}
					if (myPoints) {

						if (myPoints.visible != true) {

							myPoints.visible = true;
							if (options.eventListeners) options.eventListeners.addParticle(myPoints);
							if (guiSelectPoint) {

								guiSelectPoint.addMesh(myPoints);
								myPoints.children.forEach(child => guiSelectPoint.addMesh(child));

							}

						}

					} else {

					const points = undefined;

						//for debug
						//Выводим углы вместо вершин. Нужно для отладки равномерного распределения вершин в гиперсфре
						//См. randomPosition()
						/*
						points = [];
						settings.object.geometry.position.forEach(vertive => points.push(vertive.angles));
						*/

						if (
							(classSettings.settings.object.color != undefined) &&
							(typeof classSettings.settings.object.color != "object") &&
							(typeof classSettings.settings.object.color != "function")
						) {

							const color = new three.THREE.Color(classSettings.settings.object.color);
							classSettings.settings.options.setPalette(new ColorPicker.palette({ palette: [{ percent: 0, r: color.r * 255, g: color.g * 255, b: color.b * 255, },] }));

						}
						const pointsOptions = {

							name: settings.object.name,
							color: this.color(),
							colors: settings.object.geometry.colors,
							opacity: settings.object.geometry.opacity,
							onReady: (points) => {

								myPoints = points;
								myPoints.userData.raycaster = raycaster;
								gui(myPoints);
								intersection(points);

							},
							guiPoints: settings.guiPoints,

						}
					 	if (settings.object.type) pointsOptions.type = settings.object.type;
						new MyPoints(points, scene, {

							pointsOptions: pointsOptions,
							options: settings.options,
							object: settings.object,
							bufferGeometry: settings.bufferGeometry,
							isPositionControllerReadOnly: true,
							isSetPosition: settings.isSetPosition,
							guiPoints: settings.guiPoints,

						});

					}

				}

			}
			this.projectGeometry();

			//шаг проигрывателя player
			//Все вершины постепенно движутся в положение, при котором вершины окажутся на максимальном удалении друг от друга.
			this.distanceOfVertices = (timeId, t) => {

				if (timeId === 0) return;//не вычисляется средняя точка когда проигрыватель в начале
				classSettings.compute ||= {};
				const compute = classSettings.compute;
				if (compute.isUseCPU === undefined) compute.isUseCPU = false;
				compute.config ||= {};
				const config = compute.config;
				if (config.ETA_0 === undefined) config.ETA_0 = 0.01;
				config.type ||= 'START_COMPUTE';
				config.pointsPerStep = settings.object.geometry.angles.length;
/*deprecated
				if (config.REPULSION_STRENGTH === undefined) {
					const a = (config.a != undefined) ? config.a : 50;
					config.REPULSION_STRENGTH = a / config.pointsPerStep;// Сила отталкивания. Чем меньше значение, тем слабее силы отталкивания между точками, и тем медленнее они двигаются				
				}
*/
				
//				if (config.DAMPING === undefined) config.DAMPING = 0.95; // Демпфирование движения
				
				//Hyperbola parametr. See RandomVertice.calculateHyperbola
				if (config.p === undefined) {
					//Select one:
					
					//config.p = 0.99;
					config.p = 0;//Прямая линия: y = x (через точки (0,0) и (π,π))
					//config.p = 1;// Два отрезка: вертикальный и горизонтальный
				}					

				//config for GPU

				config.DEBUG_MODE = classSettings.debug ? true : false;
				
				const playerOptions = settings.options.playerOptions;
				config.baseRadius = playerOptions.min;
				config.radiusMax = playerOptions.max;
				config.totalSteps = playerOptions.marks;
				
//				config.pointsPerStep = settings.object.geometry.angles.length;

				//Select one:
				
				//Случайная точка не вычисляется. Вместо этого возвращается PSEUDO_RANDOM
				if (config.RANDOM_POINTS === undefined) config.RANDOM_POINTS = 0;
		
				//Вычисляется случайное число.
				//В GPU для получения случайного числа применяется хеширование(Hashing).Простой генератор псевдослучайных чисел(PCG).Permuted Congruential Generator(Перемешанный конгруэнтный генератор).
				//Этот метод лучше всего вычисляет случайное число, но требует много времени на вычисления если не оптимизировать Google Chrome.
				//Инструкция по оптимизации находится в Technical Guide: Enabling High-Performance GPU for Google Chrome https://github.com/anhr/universe/blob/main/hyperSphere/HUniverseEngine.md#technical-guide-enabling-high-performance-gpu-for-google-chromeИнструкцию по оттимизации смотри в D:\My documents\MyProjects\webgl\three.js\GitHub\universe\main\hyperSphere\webGPUHUniverse.js
				if (config.RANDOM_POINTS === undefined) config.RANDOM_POINTS = 1;
		
				//Вычисляется случайное число.
				//ВНИМАНИЕ!!! Сейчас этот метод не применяю потому что он не дает преимуществ перед config.RANDOM_POINTS = 1 после оптимизации Google Chrome.
				//Анализ производительности вычислений в GPU показал, что генерация случайного числа внутри WebGPU по методу хеширования(Hashing) (RANDOM_POINTS = 1) крайне затратно.
				//Для того, что бы генерация случайного числа внутри WebGPU по методу хеширования(Hashing) (RANDOM_POINTS = 1) проходила быстро на Goole Chrome, браузер надо оптимизировать.
				//Инструкция находится в Technical Guide: Enabling High-Performance GPU for Google Chrome https://github.com/anhr/universe/blob/main/hyperSphere/HUniverseEngine.md#technical-guide-enabling-high-performance-gpu-for-google-chrome
				//Например при totalSteps = 100; и pointsPerStep = 500; время итерации заняло 14.644 сек.
				//по сравненияю со временем итерации без генератора случайного числа RANDOM_POINTS = false 4.733 сек.
				//Поэтому для GPU применяю метод Lookup Table (LUT) — таблицу предварительно вычисленных значений.
				//Случайные числа вычисляются на JS и затем через буфер передаются на GPU.
				//Этот метод работает гораздо быстрее но случайные числа не сосвем случайные.
				//config.RANDOM_POINTS = 2;
				
				if (config.RANDOM_POINTS === 0) {
					if (config.PSEUDO_RANDOM === undefined) config.PSEUDO_RANDOM = 0.5;
					const min = 0, max = 1;
					if ((config.PSEUDO_RANDOM < min) || (config.PSEUDO_RANDOM > max)) console.error(sHyperSphere + '.project.distanceOfVertices: Invalid config.PSEUDO_RANDOM = ' + config.PSEUDO_RANDOM + '. Available range from ' + min + ' to ' + max + '.');
					if (classSettings.debug) classSettings.debug.random = () => { return config.PSEUDO_RANDOM };
				}
				const computeCPU = () => {
					
					//Эта строка нужна для выполнения итерации вычисления гиперсферы с разными параметрами
					//при условии, что вычислния выполняются на CPU classSettings.compute.isUseCPU = true
					//Например на странице http://localhost/anhr/universe/main/hyperSphere/Examples/dampingGraph.html
					//в цикле вычисляются гиперсферы дла разных значений DAMPING
					classSettings.settings.options.isComputeCPU = true;
					
					classSettings.distanceOfVertices({
						timeId: timeId,
						this: this,
						options: options,
						t: t,
					});
				}
				if (!classSettings.distanceOfVertices || !classSettings.distanceOfVertices.webGPU || classSettings.compute.isUseCPU) computeCPU();
				else classSettings.distanceOfVertices.webGPU.compute(computeCPU, compute, settings, this);
				return true;//player pause

			}

			if (classSettings.debug)
				classSettings.debug.logTimestamp('Project. ');

		}
		this.onSelectSceneEnd = (timeId) => {

			classSettings.overriddenProperties.onSelectSceneEndSetDrawRange(timeId);
			const player = options.player;
			
			//Если не установить это значение, то будет неверно устанавливаться значение w в 
			player.endSelect();
			
			player.continue();
			
		}
		if (classSettings.mode === undefined) classSettings.mode = 0;//решил оставить режим, в котором сначала добавляются ребра а потом уже создаются вершины для них
		switch (classSettings.mode) {

			//connect vertices by edges
			case 0:

				//default vertices
				if (this.verticesCountMin === undefined) {

					console.error(sHyperSphere + ': Please define verticesCountMin in your child class.');
					break;

				}
				const count = position.count === undefined ? this.verticesCountMin : position.count;
				if (count < 2) {

					//Сюда попадает когда вычисляется единичная случайная точка
					//Для проверки в файле http://localhost/anhr/commonNodeJS/master/HyperSphere/Examples/circleOnSphere.html
					//установить params.op = true - создать одну случайную точку
					//Запустить http://localhost/anhr/commonNodeJS/master/HyperSphere/Examples/circleOnSphere.html
					//console.error(sHyperSphere + ': Invalid classSettings.settings.object.geometry.position.count < 2');
					//return;

				}

				if (probabilityDensity) {

					//для 2D гиперсферы это плотность вероятности распределения вершин по поверхости сферы в зависимости от третьей координаты вершины z = vertice.[2]
					//Плотности разбил на несколько диапазонов в зависимости от третьей координаты вершины z = vertice.[2]
					//Разбил сферу на sc = 5 сегментов от 0 до 4.
					//Границы сегментов вычисляю по фомулам:
					//Высота сегмента hs = d / sc = 2 / 5 = 0.4
					//Нижняя граница hb = hs * i - r
					//Верхняя граница ht = hs * (i + 1) - r
					//где r = 1 - радиус сферыб d = 2 * r = 2 - диаметр сферы, i - индекс сегмента
					//0. From -1 to -0.6
					//1. From -0.6 to -0.2
					//2. From -0.2 to 0.2
					//3. From 0.2 to 0.6
					//4. From 0.6 to 1
					console.log('');
					console.log('Probability density.');
					const table = [];
					probabilityDensity.forEach((segment, segmentId) => {

						segment.density = segment.count / segment[_this.probabilityDensity.sectorValueName];//segment.square;
						segment.height = segment.ht - segment.hb;
						table.push(segment);

					})
					const sectorValueName = _this.probabilityDensity.sectorValueName;
					if (!sectorValueName) console.error(sHyperSphere + ': Invalid sectorValueName = ' + sectorValueName);
					console.table(table, ['count', 'hb', 'ht', 'height', sectorValueName, 'density']);
					console.log('');
					classSettings.debug.logTimestamp('Push positions. ');

				}
				this.pushEdges = () => {

					const geometry = this.classSettings.settings.object.geometry, edges = geometry.indices.edges, position = geometry.position;

					//Localization

					const lang = { progressTitle: "Creating edges.<br>Vertice's edges %s from " + this.verticeEdgesLength, };

					switch (settings.options.getLanguageCode()) {

						case 'ru'://Russian language

							lang.progressTitle = 'Создание ребер.<br>Ребер у вершины %s из ' + this.verticeEdgesLength;
							break;

					}

					if (classSettings.edges.creationMethod === undefined) classSettings.edges.creationMethod = edgesCreationMethod.Random;
					switch (classSettings.edges.creationMethod) {

						case edgesCreationMethod.Random:
							let verticeEdgesCur = 1, verticeId = 0,
								boCompleted = false;//Кажется это не нужно
							const progressBar = new ProgressBar(settings.options.renderer.domElement.parentElement, () => {

								const nextVertice = () => {

									progressBar.value = verticeId;

									//цикл поиска вершины, в которую можно добавить еще одно ребро
									const verticeIdStart = verticeId;
									do {

										verticeId++;
										if (verticeId >= position.length) {

											verticeEdgesCur++;
											progressBar.title(lang.progressTitle.replace('%s', verticeEdgesCur + 1));
											if (verticeEdgesCur >= this.verticeEdgesLength) {

												if (this.projectGeometry) this.projectGeometry();
												if (classSettings.debug) classSettings.debug.logTimestamp('Push edges. ');
												progressBar.remove();
												const edges = settings.object.geometry.indices[0], times = settings.object.geometry.times;
												edges.timeEdgesCount = edges.length;
												if (times) {

													const timeVerticesCount = settings.object.geometry.times[0].length;
													for (let timeId = 1; timeId < settings.object.geometry.rCount; timeId++){
	
														const  shift = timeVerticesCount * timeId;
														for (let edgeId = 0; edgeId < edges.timeEdgesCount; edgeId++) {
	
															const edge = edges[edgeId];
															edges.push([edge[0] + shift, edge[1] + shift]);
	
														}
															
													}

												}
												if (this.classSettings.projectParams) this.project(this.classSettings.projectParams.scene, this.classSettings.projectParams.params);
												if (times && classSettings.edges.project)
													this.setEdgesRange();
												if (classSettings.overriddenProperties.project) classSettings.overriddenProperties.project();
												if (classSettings.overriddenProperties.onCreateEdgesCompleted) classSettings.overriddenProperties.onCreateEdgesCompleted();
												boCompleted = true;
												return;

											}
											verticeId = 0;

										}

									} while ((position[verticeId].edges.length >= this.verticeEdgesLength) && (verticeIdStart != verticeId));
									progressBar.step();

								}
								if (boCompleted) return;
								let oppositeVerticeId = verticeId + 1;
								if (oppositeVerticeId >= position.length) oppositeVerticeId = 0;
								//Поиск вершины у которой ребер меньше максимального количества ребер и у которой нет нового ребра
								const oppositeVerticeIdFirst = oppositeVerticeId;
								while (true) {

									const oppositeVerticeEdges = position[oppositeVerticeId].edges;
									if (oppositeVerticeEdges.length < this.verticeEdgesLength) {

										//поиск нового ребра в списке ребер этой вершины
										let boContinue = false;
										for (let oppositeVerticeEdgeId = 0; oppositeVerticeEdgeId < oppositeVerticeEdges.length; oppositeVerticeEdgeId++) {

											const oppositeVerticeEdge = edges[oppositeVerticeEdges[oppositeVerticeEdgeId]];
											if (
												(oppositeVerticeEdge[0] === verticeId) && (oppositeVerticeEdge[1] === oppositeVerticeId) ||
												(oppositeVerticeEdge[1] === verticeId) && (oppositeVerticeEdge[0] === oppositeVerticeId)
											) {

												boContinue = true;//это ребро уже существует
												break;

											}

										}
										if (boContinue) {

											oppositeVerticeId++;
											if (oppositeVerticeId >= position.length) oppositeVerticeId = 0;
											continue;//Новое ребро уже есть в текущей вершине. Перейти на следующую вершину

										}
										break;//нашел противоположное ребро

									} else {

										oppositeVerticeId++;
										if (oppositeVerticeId >= position.length) oppositeVerticeId = 0;

									}
									if (oppositeVerticeIdFirst === oppositeVerticeId) break;

								}

								//Возможно был пройден полный круг поиска противолположной вершины и ничего найдено не было
								if (verticeId != oppositeVerticeId) edges.push([verticeId, oppositeVerticeId]);

								nextVertice();

							}, {

								sTitle: lang.progressTitle.replace('%s', verticeEdgesCur + 1),
								max: position.length,
								timeoutPeriod: 3,

							});
							break;
						default: console.error(sHyperSphere + ': pushEdges. Invalid classSettings.edges.creationMethod = ' + classSettings.edges.creationMethod);

					}

				}
				this._verticeEdgesLength = this.verticeEdgesLengthMax;

				if (
					classSettings.edges &&
					(classSettings.settings.object.geometry.indices.edges.length === 0)//ребер нет
				) this.pushEdges();//Для экономии времени не добавляю ребра если на холст вывожу только вершины
				else if (this.classSettings.projectParams) this.project(this.classSettings.projectParams.scene, this.classSettings.projectParams.params);

				break;

			case 1: indices.edges.pushEdges(); break;//push edges. сначала добавляются ребра а потом уже создаются вершины для них
			default: console.error(sHyperSphere + ': Unknown mode: ' + classSettings.mode); return;

		}

		let cEdges;
		if (options.dat && options.dat.gui && (classSettings.boGui != false)) {

			const getLanguageCode = options.getLanguageCode;

			//Localization

			const lang = {

				vertices: 'Vertices',
				verticesCount: 'Count',
				verticesCountTitle: 'Vertices count',

				edges: 'Edges',
				edgesTitle: 'Create edges',

				edge: 'Edge',

				verticeEdgesCountTitle: 'Количество ребер у вершины',

				project: 'Project',
				projectTitle: 'Project edges onto canvas',

			};

			const _languageCode = getLanguageCode();

			switch (_languageCode) {

				case 'ru'://Russian language

					lang.vertices = 'Вершины';
					lang.verticesCount = 'Количество';
					lang.verticesCountTitle = 'Количество вершин';

					lang.edges = 'Ребра';
					lang.edgesTitle = 'Создать ребра';

					lang.edge = 'Ребро';

					lang.verticeEdgesCountTitle = 'Количество ребер у вершины';

					lang.project = 'Отображать';
					lang.projectTitle = 'Отображать ребра на холсте';

					break;

			}

			const folders = options.dat.gui.__folders;
			let fParent;
			Object.keys(folders).forEach((key) => {

				const folder = folders[key], id = folder.id;
				if (id && (id === 'fOptions')) fParent = folder;

			});
			const name = this.name(getLanguageCode);
			if (fParent.__folders[name]) return;//на холсте несколько гиперсфер
			const fHyperSphere = fParent.addFolder(name), dat = three.dat;
			const addSettingsFolder = classSettings.overriddenProperties.addSettingsFolder;
			if (addSettingsFolder) addSettingsFolder(fParent, getLanguageCode);

			if (this.save) this.save(fHyperSphere, classSettings.settings);//save vertices to file
			
			//vertices

			const fVertices = fHyperSphere.addFolder(lang.vertices);
			fVertices.add(new PositionController((shift) => { cVerticesCount.setValue(settings.object.geometry.angles.length + shift); },
				{ settings: { offset: 1, }, min: 1, max: 1000, step: 1, getLanguageCode: options.getLanguageCode }));

			//Vertices count
			const cVerticesCount = dat.controllerZeroStep(fVertices, settings.object.geometry.angles, 'guiLength');
			dat.controllerNameAndTitle(cVerticesCount, lang.verticesCount, lang.verticesCountTitle);

			//vertice edges

			const fVerticeEdges = fVertices.addFolder(lang.edges);
			fVerticeEdges.add(new PositionController((shift) => { cVerticeEdgesCount.setValue(this.verticeEdgesLength + shift); },
				{ settings: { offset: 1, }, min: 1, max: 10, step: 1, getLanguageCode: options.getLanguageCode }));

			//Vertice edges count
			const cVerticeEdgesCount = dat.controllerZeroStep(fVerticeEdges, this, 'verticeEdgesLength');
			dat.controllerNameAndTitle(cVerticeEdgesCount, lang.verticesCount, lang.verticeEdgesCountTitle);

			//edges

			const objectEdges = { boEdges: ((typeof classSettings.edges) === 'object') || (classSettings.edges === true) ? true : false },
				setCockie = () => { options.dat.cookie.setObject(_this.cookieName, { edges: classSettings.edges, edgesOld: edgesOld, }); };
			if (!classSettings.overriddenProperties.isEdgesOnly) classSettings.overriddenProperties.isEdgesOnly = () => { return false; }
			cEdges = fHyperSphere.add(objectEdges, 'boEdges').onChange((boEdges) => {

				if (boEdges) {

					classSettings.edges = edgesOld;
					if (!classSettings.edges) classSettings.edges = { project: false, }
					cProject.setValue(classSettings.edges.project);

				} else {

					if (classSettings.overriddenProperties.isEdgesOnly()) {

						cEdges.setValue(true);
						return;

					}
					edgesOld = classSettings.edges;
					classSettings.edges = false;

				}

				displayEdge();
				_this.projectGeometry();
				setCockie();

			});
			const fEdge = fHyperSphere.addFolder(lang.edge),
				objectEdge = { boProject: ((typeof classSettings.edges) === 'object') ? classSettings.edges.project : false },
				cProject = fEdge.add(objectEdge, 'boProject').onChange((boProject) => {

					if (classSettings.edges.project === boProject) return;
					classSettings.edges.project = boProject;
					_this.projectGeometry();
					setCockie();

				}),
				displayEdge = () => { _display(fEdge.domElement, classSettings.edges); };
			displayEdge();
			dat.controllerNameAndTitle(cEdges, lang.edges, lang.edgesTitle);
			dat.controllerNameAndTitle(cProject, lang.project, lang.projectTitle);

		}
		this._verticeEdgesLength;
		this.boTestVertice = true;

	}

	setArc(radius, length) { this.arc = π * (/*radius - */length); }
	/**
	 * get radius for for current time
	 */
	get r() { return this.classSettings.overriddenProperties.rTime(); }
	/**
	 * get default color is 'lime'
	 */
	get defaultColor() { return 'lime'; }

	/**
	 * get hyper sphere angles. See <b>classSettings.settings.object.geometry.angles</b> parameter of the <b>hyperSphere</b> constructor.
	 */
	get angles() {

		//без разницы какую строку выбрать
		return this.classSettings.settings.object.geometry.angles;
		//return this.classSettings.settings.object.geometry.position.angles
	
	}
	/**
	 * set hyper sphere angles. See <b>classSettings.settings.object.geometry.angles</b> parameter of the <b>hyperSphere</b> constructor.
	 */
	set angles(anglesNew) {

		if (this.classSettings.settings.object.geometry.angles.length != anglesNew.length) {

			console.error(sHyperSphere + ': set angles. Invalid anglesNew.length = ' + anglesNew.length);
			return;
		}
		this.classSettings.settings.object.geometry.angles.forEach((angles, anglesId) => {

			const anglesNewItem = anglesNew[anglesId];
			angles.forEach((angle, angleId) => { angles[angleId] = anglesNewItem[angleId] });
			
		})

	}
	/**
	 * get vertice edges length
	 */
	get verticeEdgesLength() { return this._verticeEdgesLength; }

	//base methods

	/**
	 * Push random longitude into vertice angles
	 * @param {array} verticeAngles vertice angles
	 */
	pushRandomLongitude(verticeAngles) {

		const ranges = this.classSettings.settings.object.geometry.angles.ranges, longitudeRange = ranges[ranges.length - 1];
		verticeAngles.push(Math.random() * (longitudeRange.max - longitudeRange.min) + longitudeRange.min);
		
	}
	/**
	 * Base method that returns a space dimension.
	 * @returns a console error if your call this method directly.
	 */
	get dimension() { console.error(sOverride.replace('%s', 'dimension')) }//
	/**
	 * Base method that returns a name of the hyper sphere in the child classes.
	 * @returns a console error if your call this method directly.
	 */
	name() { console.error(sOverride.replace('%s', 'name')); }
	/* *
	 * Base method that returns a RandomVertices child class.
	 * @returns a console error if your call this method directly.
	 */
//	newRandomVertices() { console.error(sOverride.replace('%s', 'newRandomVertices')); }

	/////////////////////////////////////base methods

	/**
	 * Writes to console an important information about hyper sphere, that can help you for debugging.
	 */
	logHyperSphere() {

		if (!this.classSettings.debug || (this.classSettings.debug.log === false)) return;
		console.log(this.cookieName);
		let i = 0, progressBarValue = 0,
			log = 0;//position log
		const settings = this.classSettings.settings, geometry = settings.object.geometry, position = geometry.position, edges = geometry.indices.edges,
			sLogHyperSphere = sHyperSphere + ': logHyperSphere()',
			progressBar = new ProgressBar(settings.options.renderer.domElement.parentElement, () => {

				switch (log){
					case 0://vertices log
						const vertice = position[i];
						console.log('vertice[' + i + '] = ' + JSON.stringify(vertice) + ', timeId = ' + vertice.timeId + ', angles = ' + JSON.stringify(vertice.angles) + ' edges = ' + JSON.stringify(vertice.edges) + ' r = ' + vertice.radius);
						break;
					case 1://edges log
						const edge = edges[i];
						console.log('edges[' + i + '] = ' + JSON.stringify(edge))
						break;
					default: console.error(sLogHyperSphere + '. Invalid log = ' + log);
				}
				progressBar.value = progressBarValue;
				progressBarValue++;
				i++;
				switch (log){
					case 0://position log
						if (i === position.length) {

							if (this.classSettings.debug.edges === false) {
								
								progressBar.remove();
								break;

							}
							log++;//edges log
							i = 0;

						}
						progressBar.step();
						break;
					case 1://edges log
						if (i >= edges.length) {
							
							progressBar.remove();
							this.oldR = undefined;
							if (this.classSettings.debug)
								this.classSettings.debug.logTimestamp('Geometry log. ');
							
						} else progressBar.step();
						break;
					default: console.error(sLogHyperSphere + '. Invalid log = ' + log);
				}
				
			}, {

			sTitle: 'Geometry log',
			max: position.length - 1 + edges.length - 1,

		});
		
	}
	/**
	 * <pre>
	 * Writes a console error, if any vertices angle is out of the angles range. Normalizes a vertices angle to available range, if out of the angles range is occures.
	 * Writes a console error, if identifier of any edge of the vertices is incorrect.
	 * </pre>
	 */
	Test(){

		if (!this.classSettings.debug) return;
		
		const geometry = this.classSettings.settings.object.geometry;
		geometry.position.test();

		//for future using
		if (geometry.indices.faces) geometry.indices.faces.test();
		
	}
	/**
	 * Writes a console error, if vertice edges count is incorrect.
	 * @param {object} vertice vertice for testing
	 * @param {string} strVerticeId name of the vertice Id
	 */
	TestVertice(vertice, strVerticeId){

		if (!this.boTestVertice) return;
		if (this.classSettings.edges === false) return;
		if (
			(vertice.edges.length < (this.verticeEdgesLength - 1)) &&//Допускается количество ребер на одно меньше максимального значения потому что при опреденном количестве вершин для некоротых вершин не хватает противоположных вершин
			(this.classSettings.settings.object.geometry.angles.length > 2)//Количество вершин больше 2
		)
			console.error(sHyperSphere + ': Test(). Invalid ' + strVerticeId + '.edges.length = ' + vertice.edges.length);
		
	}
	/**
	 * Converts a vertice angles to vertice position.
	 * @param {number|array} anglesId 
	 * <pre>
	 * number: vertice id
	 * array: array of the vertice angles
	 * </pre>
	 * @param {number} timeId player time id
	 * @returns Vertice position.
	 */
	angles2Vertice(anglesId, timeId) {

		if (typeof anglesId != "number")
			return this.getPoint(anglesId, timeId);

		if (this.classSettings.debug) {
				
			if (anglesId >= this.bufferGeometry.userData.position.length) console.error(sHyperSphere + '.angles2Vertice: Invalid anglesId = ' + anglesId);
			//Пока что не вижу случая, когда надо получить position за пределами this.bufferGeometry.drawRange
			else {

				const bufferGeometry = this.bufferGeometry, drawRange = bufferGeometry.drawRange;
				if (drawRange.type === drawRange.types.vertices) {
						
					const count = bufferGeometry.drawRange.count, start = bufferGeometry.drawRange.start,
						offset = this.positionOffset(this.bufferGeometry.attributes.position, anglesId);
					let sError;
					if (bufferGeometry.index === null) {

						const positionId = offset / bufferGeometry.attributes.position.itemSize;
						if ((positionId >= (count + start)) || (positionId < start))
							sError = '. positionId = ' + positionId;
							
					} else {
							
						if ((offset >= (count + start)) || (offset < start))
							sError = '. offset = ' + offset;

					}
					if ( sError != undefined ) console.error(sHyperSphere + '.angles2Vertice: anglesId = ' + anglesId + sError + ' is out of range from ' + start + ' to ' + (count + start));

				}

			}

		}
		const userData = this.classSettings.settings.bufferGeometry.userData, playerIndexCur = userData.timeId;
		if (timeId === undefined) timeId = playerIndexCur;
		userData.timeId = timeId;
		const vertice = this.bufferGeometry.userData.position[anglesId];
		userData.timeId = playerIndexCur;
		return vertice;

	}
	/**
	 * Converts a vertice position to vertice angles.
	 * @param {array} vertice array of the vertice axes
	 * @returns Vertice angles.
	 */
	vertice2angles(vertice) {
	
		//https://en.wikipedia.org/wiki/N-sphere#Spherical_coordinates
		//тангенс — отношение стороны противолежащего катета vertice[1] к стороне прилежащегоvertice[0], (tg или tan);
		const x = [],//для разных размерностей гиперсферы координаты вершины расположены в разном порядке в соответствии с this.axes.indices
			n = this.dimension - 1, φ = [], atan2 = Math.atan2, sqrt = Math.sqrt;

		if (vertice.length <= n) {

			console.error(sHyperSphere + ': vertice2angles. Invalid vertice.length = ' + vertice.length);
			return;
		
		}

		for (let index = 0; index < vertice.length; index++) x.push(vertice[this.axes.indices[index]]);

		for (let i = 0; i < n; i++) {

			const axes = {};
			if (i === (n - 1)) {
			
				axes.y = x[n]; axes.x = x[n - 1];
			
			} else {
			
				let sum = 0;
				for(let j = (i + 1); j <= n; j++) sum += x[j] * x[j];
				axes.y = sqrt(sum); axes.x = x[i];

			}
			const rotateLatitude = this.getRotateLatitude(i);
			φ.push((rotateLatitude === 0 ? 1 : -1) * atan2(axes.y, axes.x) - rotateLatitude);//Для широты меняем знак угола что бы положительная широта была в северном полушарии
		
		
		}

		//установить углы так, что бы они влезли допустимый диапазон органов управления углов, когда пользователь захочет посмотреть или изменить эти углы
		const longitudeId = φ.length - 1, latitudeId = longitudeId - 1, altitudeId = latitudeId - 1,
			ranges = this.classSettings.settings.object.geometry.angles.ranges;
		let latitude = φ[latitudeId], longitude = φ[longitudeId], altitude = φ[altitudeId];
		if (altitude != undefined) {//у одномерной и двумернй гиперсферы нет высоты

			const altitudeRange = ranges[altitudeId];
			if (altitude > altitudeRange.max) {//π / 2
			
			} else if (altitude < altitudeRange.min) {//0
			
				console.error('Under constraction')
				altitude -= π;

			}
			φ[altitudeId] = altitude;
		
		}
		if (latitude != undefined) {//у одномерной гиперсферы нет широты
		
			const latitudeRange = ranges[latitudeId];//, longitudeRange = ranges[longitudeId];
			if (latitude > latitudeRange.max) {//π / 2
			
				latitude = π - latitude;

				//долготу развернуть на 180 градусов
				if (longitude > 0) longitude -= π;
				else if (longitude < 0) longitude += π;
			
			} else if (latitude < latitudeRange.min) {//- π / 2
			
				console.error('Under constraction')
				latitude -= π;

			}
			φ[latitudeId] = latitude;
			φ[longitudeId] = longitude;

		}
	
		return φ;

	}

}

const edgesCreationMethod = {
	
	Random: 0,//'Random',
	NearestVertice: 1,//'NearestVertice',
	
}
Object.freeze(edgesCreationMethod);
/**
 * Enums a methods for creating edges:
 * <pre>
 * Random: every vertice of the edge have random position.
 * NearestVertice: Vertices of the edge have nearest position.
 * </pre>
 * */
HyperSphere.edgesCreationMethod = edgesCreationMethod;

/**
 * <a href="../../../master/nD/jsdoc/" target="_blank">ND</a>
 * */
HyperSphere.ND = ND;

export default HyperSphere;

const _display = (element, boDisplay) => { element.style.display = boDisplay === false ? 'none' : 'block'; }
