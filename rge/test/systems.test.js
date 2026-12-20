import test from 'node:test'; import assert from 'node:assert/strict'; import {createWater} from '../src/water.js'; import {createCloth} from '../src/cloth.js';
test('water depth contract',()=>{const w=createWater({level:2});assert.equal(w.depth(1),1);assert.equal(w.depth(3),0)});
test('cloth pin contract',()=>{const c=createCloth([{x:0,y:1,z:0,pinned:true},{x:0,y:1,z:0}]);c.fixedUpdate(1/60);assert.equal(c.points[0].y,1);assert.ok(c.points[1].y<1)});
