/* Camera coverage for the scenes: extra stills of the same moment from other angles (written by hand, 20 Dec 2026).
   The player opens a spoken line on its talking clip for a sentence or two, then cuts between these stills,
   each with its own slow camera move. No new video was made for this.

   files: name -> [kind, faces, fx, fy]
     kind   base (the scene's main still), cu (close-up), ots (over the shoulder), prof (profile), ins (insert),
            wide, high (looking down), low (looking up), react (someone listening)
     faces  who can be seen speaking in the shot, space separated ('' for none). 'you' means the visitor's back is in shot.
     fx fy  the point the camera moves toward (0 to 1 across and down)
   pools: scene -> the shots that can be cut to while someone speaks in that scene (first is the main still)
   home:  where to cut to when someone speaks who isn't in the room (a phone call)
   line:  lines that need a particular pool
*/
window.SHOTS = (function () {
  'use strict';
  var files = {
    host: ['base', 'host', .5, .34], 'shots/h_cu': ['cu', 'host', .5, .38], 'shots/h_34l': ['prof', 'host', .45, .34], 'shots/h_34r': ['prof', 'host', .5, .34],

    door: ['base', 'walter', .62, .26], 'shots/door_ots': ['ots', 'walter you', .78, .28], 'shots/door_cu': ['cu', 'walter', .45, .34],
    'shots/door_prof': ['prof', 'walter', .5, .36], 'shots/door_ins': ['ins', '', .55, .55], 'shots/door_hand': ['ins', '', .45, .58],
    'shots/door_wide': ['wide', 'you', .62, .4],

    kitchen: ['base', 'walter', .48, .3], 'shots/k_ots': ['ots', 'walter you', .5, .3], 'shots/k_cu': ['cu', 'walter', .56, .3],
    'shots/k_prof': ['prof', 'walter', .55, .3], 'shots/k_hands': ['ins', '', .6, .55], 'shots/k_high': ['high', 'walter', .45, .42],
    'shots/k_wide': ['wide', 'walter you', .55, .5],
    'shots/k_phone': ['cu', 'walter', .55, .3], 'shots/k_ots_phone': ['ots', 'walter you', .6, .33],

    tyler: ['base', 'tyler', .33, .3], 'shots/t_cu': ['cu', 'tyler', .45, .3], 'shots/t_prof': ['prof', 'tyler', .62, .3], 'shots/t_wide': ['wide', 'tyler', .5, .42],

    kitchen_card: ['base', 'walter', .62, .3], 'shots/kc_cu': ['cu', 'walter', .55, .3], 'shots/kc_ins': ['ins', '', .45, .5], 'shots/kc_ots': ['ots', 'walter you', .48, .33],

    card_quiet: ['base', 'walter', .6, .3], 'shots/cq_ins': ['ins', '', .5, .55], 'shots/cq_prof': ['prof', 'walter', .5, .32], 'shots/cq_ots': ['ots', 'walter you', .6, .4],

    table: ['base', '', .5, .5], 'shots/tb_pad': ['ins', '', .55, .55], 'shots/tb_ots': ['ots', 'walter you', .5, .38],

    gary: ['base', 'gary walter', .62, .3], 'shots/g_low': ['low', 'gary', .5, .26], 'shots/g_cu': ['cu', 'gary', .6, .35],
    'shots/g_wcu': ['react', 'walter', .55, .35], 'shots/g_card': ['ins', '', .55, .6], 'shots/g_wide': ['wide', 'gary walter', .72, .42],
    'shots/g_phone': ['cu', 'gary', .5, .3],

    walter_low: ['base', 'walter', .5, .3], 'shots/wl_cu': ['cu', 'walter', .5, .36], 'shots/wl_ots': ['ots', 'walter you', .62, .3],
    'shots/wl_photo': ['ins', '', .4, .5], 'shots/wl_prof': ['prof', 'walter', .7, .3], 'shots/wl_wide': ['wide', 'walter', .45, .48],

    joanne: ['base', 'joanne', .36, .35], 'shots/j_cu': ['cu', 'joanne', .56, .35], 'shots/j_prof': ['prof', 'joanne', .6, .35],
    'shots/j_ins': ['ins', '', .55, .55], 'shots/j_wide': ['wide', 'joanne', .52, .55],

    car: ['base', 'you', .5, .4], 'shots/c_hands': ['ins', 'you', .5, .5], 'shots/c_ext': ['wide', '', .55, .6], 'shots/c_phone': ['ots', 'you', .5, .4],

    desk: ['base', '', .5, .5], 'shots/d_ins': ['ins', '', .45, .5], 'shots/d_ots': ['ots', 'you', .5, .45], 'shots/d_wide': ['wide', 'you', .4, .5],

    marisol: ['base', 'marisol', .55, .3], 'shots/m_cu': ['cu', 'marisol', .45, .3], 'shots/m_down': ['react', 'marisol', .45, .35],
    'shots/m_ext': ['wide', 'marisol', .45, .4], 'shots/m_ins': ['ins', '', .55, .4], 'shots/m_prof': ['prof', 'marisol', .4, .35],

    nextdoor: ['base', 'walter', .65, .3], 'shots/nd_ots': ['ots', 'walter you', .7, .35],

    kitchen_next: ['base', 'walter', .5, .3], 'shots/kn_cu': ['cu', 'walter', .45, .35], 'shots/kn_ots': ['ots', 'walter you', .65, .35],
    'shots/kn_prof': ['prof', 'walter', .45, .35], 'shots/kn_ins': ['ins', '', .5, .55], 'shots/kn_wide': ['wide', 'walter you', .55, .45],
    'shots/f_walter': ['prof', 'walter', .4, .3],

    giftcards: ['base', 'walter', .5, .3], 'shots/gc_cu': ['cu', 'walter', .5, .35], 'shots/gc_ins': ['ins', '', .55, .55], 'shots/gc_ots': ['ots', 'walter you', .35, .35],

    fridge: ['ins', '', .5, .4]
  };
  var pools = {
    host: ['host', 'shots/h_cu', 'shots/h_34l', 'shots/h_34r'],
    door: ['door', 'shots/door_ots', 'shots/door_cu', 'shots/door_prof', 'shots/door_ins', 'shots/door_hand', 'shots/door_wide'],
    kitchen: ['kitchen', 'shots/k_ots', 'shots/k_cu', 'shots/k_prof', 'shots/k_hands', 'shots/k_high', 'shots/k_wide'],
    kitchen_phone: ['shots/k_phone', 'shots/k_ots_phone', 'shots/k_prof', 'shots/k_hands'],
    tyler: ['tyler', 'shots/t_cu', 'shots/t_prof', 'shots/t_wide'],
    kitchen_card: ['kitchen_card', 'shots/kc_cu', 'shots/kc_ins', 'shots/kc_ots'],
    card_quiet: ['card_quiet', 'shots/cq_ins', 'shots/cq_prof', 'shots/cq_ots'],
    table: ['table', 'shots/tb_pad', 'shots/tb_ots'],
    gary: ['gary', 'shots/g_low', 'shots/g_cu', 'shots/g_wcu', 'shots/g_card', 'shots/g_wide'],
    gary_phone: ['shots/g_phone', 'shots/g_wcu'],
    walter_low: ['walter_low', 'shots/wl_cu', 'shots/wl_ots', 'shots/wl_photo', 'shots/wl_prof', 'shots/wl_wide'],
    joanne: ['joanne', 'shots/j_cu', 'shots/j_prof', 'shots/j_ins', 'shots/j_wide'],
    car: ['car', 'shots/c_hands', 'shots/c_ext', 'shots/c_phone'],
    desk: ['desk', 'shots/d_ins', 'shots/d_ots', 'shots/d_wide'],
    marisol: ['marisol', 'shots/m_cu', 'shots/m_down', 'shots/m_ext', 'shots/m_ins', 'shots/m_prof'],
    nextdoor: ['nextdoor', 'shots/nd_ots'],
    kitchen_next: ['kitchen_next', 'shots/kn_cu', 'shots/kn_ots', 'shots/kn_prof', 'shots/kn_ins', 'shots/kn_wide'],
    giftcards: ['giftcards', 'shots/gc_cu', 'shots/gc_ins', 'shots/gc_ots'],
    fridge: ['fridge', 'shots/f_walter']
  };
  /* Someone on the other end of a phone call: cut to where they are. The visitor on the fraud line sits at the desk. */
  var home = { joanne: 'joanne', tyler: 'tyler', marisol: 'marisol', host: 'host' };
  var phoneYou = { marisol: 'desk' };
  /* Lines that need a particular pool */
  var line = { w10: 'kitchen_phone', w11: 'kitchen_phone', g03: 'gary_phone', w22: 'walter_low' };
  /* After a film shot ends, if the narration runs on, cut to these */
  var filmAfter = { street: ['shots/door_wide'], car: ['shots/c_hands', 'shots/c_ext'], desk: ['shots/d_wide', 'shots/d_ins'] };
  /* Moments the camera should hold still on one face, with no cutting away */
  var hold = { w24: 'shots/wl_cu', w12b: 'shots/wl_cu' };
  /* Talking clips that were made from a different still than the scene's main one */
  var lipBase = { w37: 'kitchen_next' };
  /* Talking clips left out: w13 and w14 show Walter in his coat, but by the bank call he is in his cardigan */
  var noLip = { w13: 1, w14: 1 };
  /* Longest the talking clip may run before the first cut (ms): w08 has a few bad frames just after 4 s */
  var lipMax = { w08: 3400 };
  return { files: files, pools: pools, home: home, phoneYou: phoneYou, line: line, filmAfter: filmAfter, hold: hold, lipBase: lipBase, noLip: noLip, lipMax: lipMax };
})();
