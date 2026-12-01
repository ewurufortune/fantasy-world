import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as A from '../classic-arrival.js';

const game=()=>C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});

test('you walk until you own a car, then ride in the nearest one from cars.riv',()=>{
 const s=game();
 assert.equal(A.rideOf(s),null);
 s.player.properties.push({name:'Cadillac Escalade',type:'Cars',price:80000},{name:'Bugatti Chiron',type:'Cars',price:3500000});
 assert.deepEqual(A.rideOf(s),{id:'name:Bugatti Chiron',name:'Bugatti Chiron',vehicle:5,kind:'car'});
 A.setPrimaryRide(s,'name:Cadillac Escalade');
 assert.equal(A.rideOf(s).vehicle,7,'an older save can still pick its primary ride');
 assert.equal(A.vehicleFor('Porsche 911'),1);assert.equal(A.vehicleFor('Lamborghini Huracán'),3);assert.equal(A.vehicleFor('Land Rover Range Rover'),8);
});
