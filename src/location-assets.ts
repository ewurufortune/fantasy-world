export type LocationId = "casino-floor" | "casino-cardroom" | "office" | "recording" | "talkshow" | "podcast" | "backstage" | "livingroom" | "redcarpet" | "bedroom" | "club" | "rehearsal" | "street" | "cafe" | "tourbus" | "hotel" | "musicvideo" | "rooftop" | "awards" | "velour-floor" | "velour-vip" | "police" | "police-cell" | "courtroom" | "courthouse-steps" | "yacht-deck" | "yacht-salon" | "jet-cabin" | "label-lobby" | "label-boardroom" | "label-press" | "studio-live" | "studio-lounge" | "club-bar" | "club-door" | "events-arrival" | "events-press" | "events-table" | "events-afterparty" | "arena-wing" | "arena-dressing" | "arena-crowd" | "arena-soundcheck" | "backlot-soundstage" | "backlot-trailer" | "backlot-craft" | "backlot-photo" | "yacht-bow" | "yacht-hottub" | "yacht-sundeck" | "jet-galley" | "jet-stairs" | "jet-lounge" | "home-closet" | "home-studio" | "home-kitchen" | "home-pool" | "home-beach" | "police-desk" | "police-interview" | "police-briefing" | "court-hallway" | "court-witness" | "landmark-pier" | "landmark-musicshow" | "landmark-academy" | "landmark-stagedoor" | "landmark-radio" | "landmark-park" | "landmark-market" | "landmark-karaoke" | "landmark-convention" | "landmark-opera" | "landmark-eiffel" | "landmark-shrine" | "landmark-beach" | "landmark-kiosk" | "landmark-baile" | "landmark-timessquare" | "landmark-apollo" | "landmark-therapy" | "landmark-wellness-courtyard" | "landmark-wellness-suite" | "landmark-lantern" | "vc-bodyshop" | "vc-corner" | "vc-calleocho" | "vc-garage" | "vc-motel" | "vc-warehouse" | "vc-wynwood" | "gl-awards" | "gl-convention" | "gl-pitch" | "gl-ring" | "gl-setup" | "gl-studio" | "gl-wynwood" | "gl-calleocho" | "gl-bodyshop" | "gl-sandwich" | "sl-bayfront" | "sl-birdbowl" | "sl-crandon" | "sl-designdistrict" | "sl-edgewater" | "sl-frost" | "sl-grovehouse" | "sl-gym" | "sl-jungleisland" | "sl-loandepot" | "sl-metromover" | "sl-mia" | "sl-speedway" | "sl-umiami" | "sl-venetianpool" | "sl-versailles" | "sl-vizcaya" | "sl-worldcenter" | "sl-club" | "sl-arsht" | "sl-court" | "sl-police" | "sl-yacht" | "fw-bree" | "fw-cairparavel" | "fw-castleblack" | "fw-hobbiton" | "fw-hogsmeade" | "fw-hogwarts" | "fw-kaermorhen" | "fw-kingslanding" | "fw-lanternwaste" | "fw-minastirith" | "fw-mountdoom" | "fw-rivendell" | "fw-winterfell" | "fw-novigrad" | "fw-bedchamber" | "fw-dungeon" | "fw-feasthall" | "fw-godswood" | "fw-keepsteps" | "fw-kitchen" | "fw-market" | "fw-musicroom" | "fw-pavilion" | "fw-procession" | "fw-royalbox" | "fw-stables" | "fw-study";
export type SceneAsset = {name:string;x:number;y:number;width:number;height:number;source:any};
export const locationAssets: Record<LocationId,SceneAsset[]> = {
bedroom:[{"name": "Home studio desk", "x": 70, "y": 675, "width": 650, "height": 355,source:require("../assets/scene/locations/bedroom/layer-0.webp")},{"name": "Desk chair", "x": 190, "y": 580, "width": 310, "height": 380,source:require("../assets/scene/locations/bedroom/layer-1.webp")},{"name": "Bed", "x": 1190, "y": 565, "width": 640, "height": 470,source:require("../assets/scene/locations/bedroom/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/bedroom/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/bedroom/layer-4.webp")}],
"club": [
{name: "Small stage", x: 0, y: 615, width: 1020, height: 435, source: require("../assets/scene/locations/club/layer-0.webp")},
{name: "Stage trim", x: 0, y: 785, width: 1010, height: 155, source: require("../assets/scene/locations/club/layer-1.webp")},
{name: "Drum kit", x: 0, y: 430, width: 555, height: 430, source: require("../assets/scene/locations/club/layer-2.webp")},
{name: "Stage microphone", x: 525, y: 290, width: 140, height: 585, source: require("../assets/scene/locations/club/layer-3.webp")},
{name: "Bar counter", x: 1190, y: 350, width: 730, height: 655, source: require("../assets/scene/locations/club/layer-4.webp")},
{name: "Floor", x: 0, y: 779, width: 1920, height: 301, source: require("../assets/scene/locations/club/layer-5.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 779, source: require("../assets/scene/locations/club/layer-6.webp")}
],
rehearsal:[{"name": "Road cases", "x": 1530, "y": 710, "width": 290, "height": 280,source:require("../assets/scene/locations/rehearsal/layer-0.webp")},{"name": "Microphone", "x": 690, "y": 475, "width": 115, "height": 380,source:require("../assets/scene/locations/rehearsal/layer-1.webp")},{"name": "Drum kit", "x": 765, "y": 490, "width": 480, "height": 325,source:require("../assets/scene/locations/rehearsal/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/rehearsal/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/rehearsal/layer-4.webp")}],
street:[{"name": "Bench", "x": 480, "y": 650, "width": 960, "height": 330,source:require("../assets/scene/locations/street/layer-0.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/street/layer-1.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/street/layer-2.webp")}],
cafe:[{"name": "Cafe table", "x": 665, "y": 650, "width": 590, "height": 380,source:require("../assets/scene/locations/cafe/layer-0.webp")},{"name": "Guest chair right", "x": 1085, "y": 605, "width": 380, "height": 340,source:require("../assets/scene/locations/cafe/layer-1.webp")},{"name": "Guest chair left", "x": 365, "y": 605, "width": 380, "height": 340,source:require("../assets/scene/locations/cafe/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/cafe/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/cafe/layer-4.webp")}],
"tourbus": [
{name: "Lounge sofa", x: 255, y: 475, width: 1410, height: 605, source: require("../assets/scene/locations/tourbus/layer-0.webp")},
{name: "Coffee table", x: 560, y: 720, width: 800, height: 360, source: require("../assets/scene/locations/tourbus/layer-1.webp")},
{name: "Road cases", x: 1570, y: 700, width: 350, height: 380, source: require("../assets/scene/locations/tourbus/layer-2.webp")},
{name: "Floor", x: 0, y: 820, width: 1920, height: 260, source: require("../assets/scene/locations/tourbus/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 820, source: require("../assets/scene/locations/tourbus/layer-4.webp")}
],
'hotel': [
{name: "Side table", x: 326, y: 426, width: 592, height: 571, source: require("../assets/scene/locations/hotel/layer-0.webp")},
{name: "Lounge chair", x: 174, y: 596, width: 458, height: 379, source: require("../assets/scene/locations/hotel/layer-1.webp")},
{name: "Bed", x: 1210, y: 239, width: 669, height: 598, source: require("../assets/scene/locations/hotel/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/hotel/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/hotel/layer-4.webp")}
],
musicvideo:[{"name": "Road cases", "x": 1550, "y": 825, "width": 270, "height": 250,source:require("../assets/scene/locations/musicvideo/layer-0.webp")},{"name": "Camera", "x": 180, "y": 580, "width": 320, "height": 445,source:require("../assets/scene/locations/musicvideo/layer-1.webp")},{"name": "Wardrobe rail", "x": 1390, "y": 340, "width": 440, "height": 450,source:require("../assets/scene/locations/musicvideo/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/musicvideo/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/musicvideo/layer-4.webp")}],
rooftop:[{"name": "Party bar", "x": 1370, "y": 620, "width": 495, "height": 320,source:require("../assets/scene/locations/rooftop/layer-0.webp")},{"name": "Coffee table", "x": 350, "y": 855, "width": 545, "height": 180,source:require("../assets/scene/locations/rooftop/layer-1.webp")},{"name": "Lounge sofa", "x": 175, "y": 635, "width": 800, "height": 330,source:require("../assets/scene/locations/rooftop/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/rooftop/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/rooftop/layer-4.webp")}],
awards:[{"name": "Awards lectern", "x": 1260, "y": 585, "width": 350, "height": 415,source:require("../assets/scene/locations/awards/layer-2.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/awards/layer-4.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/awards/layer-5.webp")}],
"livingroom": [
{name: "Luxury sofa", x: 275, y: 495, width: 1370, height: 585, source: require("../assets/scene/locations/livingroom-vice/layer-0.webp")},
{name: "Average sofa", x: 275, y: 495, width: 1370, height: 585, source: require("../assets/scene/locations/livingroom-vice/layer-0.webp")},
{name: "Rundown sofa", x: 275, y: 495, width: 1370, height: 585, source: require("../assets/scene/locations/livingroom-vice/layer-0.webp")},
{name: "Luxury table", x: 560, y: 775, width: 795, height: 305, source: require("../assets/scene/locations/livingroom-vice/layer-1.webp")},
{name: "Average table", x: 560, y: 775, width: 795, height: 305, source: require("../assets/scene/locations/livingroom-vice/layer-1.webp")},
{name: "Rundown table", x: 560, y: 775, width: 795, height: 305, source: require("../assets/scene/locations/livingroom-vice/layer-1.webp")},
{name: "Chandelier", x: 770, y: 0, width: 405, height: 260, source: require("../assets/scene/locations/livingroom-vice/layer-2.webp")},
{name: "Painting", x: 720, y: 150, width: 480, height: 280, source: require("../assets/scene/locations/livingroom-vice/layer-3.webp")},
{name: "Bust left", x: 90, y: 345, width: 315, height: 595, source: require("../assets/scene/locations/livingroom-vice/layer-4.webp")},
{name: "Bust right", x: 1515, y: 345, width: 315, height: 520, source: require("../assets/scene/locations/livingroom-vice/layer-5.webp")},
{name: "Luxury floor", x: 0, y: 765, width: 1920, height: 315, source: require("../assets/scene/locations/livingroom-vice/layer-6.webp")},
{name: "Average floor", x: 0, y: 765, width: 1920, height: 315, source: require("../assets/scene/locations/livingroom-vice/layer-6.webp")},
{name: "Rundown floor", x: 0, y: 765, width: 1920, height: 315, source: require("../assets/scene/locations/livingroom-vice/layer-6.webp")},
{name: "Luxury wall", x: 0, y: 0, width: 1920, height: 765, source: require("../assets/scene/locations/livingroom-vice/layer-7.webp")},
{name: "Average wall", x: 0, y: 0, width: 1920, height: 765, source: require("../assets/scene/locations/livingroom-vice/layer-7.webp")},
{name: "Rundown wall", x: 0, y: 0, width: 1920, height: 765, source: require("../assets/scene/locations/livingroom-vice/layer-7.webp")}
],
redcarpet:[{"name": "Barrier right", "x": 1265, "y": 865, "width": 575, "height": 185,source:require("../assets/scene/locations/redcarpet-v2/layer-0.webp")},{"name": "Barrier left", "x": 80, "y": 865, "width": 575, "height": 185,source:require("../assets/scene/locations/redcarpet-v2/layer-1.webp")},{"name": "Black sponsor board", "x": 95, "y": 180, "width": 1730, "height": 555,source:require("../assets/scene/locations/redcarpet-v2/layer-2.webp")},{"name": "White sponsor board", "x": 95, "y": 180, "width": 1730, "height": 555,source:require("../assets/scene/locations/redcarpet-v2/layer-3.webp")},{"name": "Crimson carpet", "x": 100, "y": 675, "width": 1720, "height": 405,source:require("../assets/scene/locations/redcarpet-v2/layer-4.webp")},{"name": "Floor", "x": 0, "y": 648, "width": 1920, "height": 432,source:require("../assets/scene/locations/redcarpet-v2/layer-5.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 648,source:require("../assets/scene/locations/redcarpet-v2/layer-6.webp")}],
office: [
{name: "Visitor chair 2", x: 915, y: 710, width: 288, height: 355, source: require("../assets/scene/locations/office/layer-0.webp")},
{name: "Visitor chair 1", x: 645, y: 680, width: 296, height: 365, source: require("../assets/scene/locations/office/layer-1.webp")},
{name: "Executive desk \u2014 right", x: 1170, y: 650, width: 700, height: 319, source: require("../assets/scene/locations/office/layer-2.webp")},
{name: "Executive chair", x: 1520, y: 550, width: 296, height: 365, source: require("../assets/scene/locations/office/layer-4.webp")},
{name: "GOLDROOM", x: 620, y: 210, width: 360, height: 257, source: require("../assets/scene/locations/office/layer-6.webp")},
{name: "NIGHTWAVE", x: 620, y: 210, width: 360, height: 230, source: require("../assets/scene/locations/office/layer-7.webp")},
{name: "Logo mounting panel", x: 580, y: 175, width: 440, height: 310, source: require("../assets/scene/locations/office/layer-8.png")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/office/layer-9.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/office/layer-13.webp")}
],
recording: [
{name: "Monitor speaker \u2014 left", x: 1030, y: 615, width: 81, height: 110, source: require("../assets/scene/locations/recording/layer-0.webp")},
{name: "Monitor speaker \u2014 right", x: 1660, y: 640, width: 81, height: 110, source: require("../assets/scene/locations/recording/layer-1.webp")},
{name: "Mixing console and display", x: 1010, y: 675, width: 750, height: 310, source: require("../assets/scene/locations/recording/layer-2.webp")},
{name: "Engineer chair \u2014 left", x: 1090, y: 545, width: 300, height: 370, source: require("../assets/scene/locations/recording/layer-4.webp")},
{name: "Engineer chair \u2014 right", x: 1500, y: 555, width: 292, height: 360, source: require("../assets/scene/locations/recording/layer-5.webp")},
{name: "Outboard equipment rack", x: 1750, y: 690, width: 150, height: 260, source: require("../assets/scene/locations/recording/layer-6.webp")},
{name: "Booth partition \u2014 transparent square opening", x: 55, y: 130, width: 920, height: 640, source: require("../assets/scene/locations/recording/layer-7.webp")},
{name: "Booth microphone", x: 560, y: 300, width: 106, height: 460, source: require("../assets/scene/locations/recording/layer-8.webp")},
{name: "Independent floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/recording/layer-10.webp")},
{name: "Independent wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/recording/layer-11.webp")},
{name: "Corporate floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/recording/layer-12.webp")},
{name: "Corporate wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/recording/layer-13.webp")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/recording/layer-14.webp")},
{name: "Back wall \u2014 acoustic panels and lights", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/recording/layer-15.webp")}
],
talkshow: [
{name: "Guest chair 2", x: 635, y: 650, width: 415, height: 355, source: require("../assets/scene/locations/talkshow/layer-1.webp")},
{name: "Guest chair 1", x: 230, y: 650, width: 415, height: 355, source: require("../assets/scene/locations/talkshow/layer-2.webp")},
{name: "Host desk", x: 1240, y: 675, width: 620, height: 280, source: require("../assets/scene/locations/talkshow/layer-3.webp")},
{name: "Host chair", x: 1470, y: 570, width: 409, height: 350, source: require("../assets/scene/locations/talkshow/layer-5.webp")},
{name: "GOLDROOM", x: 810, y: 125, width: 300, height: 215, source: require("../assets/scene/locations/talkshow/layer-7.webp")},
{name: "NIGHTWAVE", x: 810, y: 125, width: 300, height: 192, source: require("../assets/scene/locations/talkshow/layer-8.webp")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/talkshow/layer-9.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/talkshow/layer-13.webp")}
],
podcast: [
{name: "Podcast desk and microphone arms", x: 455, y: 540, width: 1030, height: 445, source: require("../assets/scene/locations/podcast/layer-0.webp")},
{name: "Host chair \u2014 right", x: 1090, y: 575, width: 427, height: 365, source: require("../assets/scene/locations/podcast/layer-2.webp")},
{name: "Guest chair \u2014 left", x: 550, y: 575, width: 427, height: 365, source: require("../assets/scene/locations/podcast/layer-3.webp")},
{name: "GOLDROOM", x: 810, y: 135, width: 300, height: 215, source: require("../assets/scene/locations/podcast/layer-5.webp")},
{name: "NIGHTWAVE", x: 810, y: 135, width: 300, height: 192, source: require("../assets/scene/locations/podcast/layer-6.webp")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/podcast/layer-7.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/podcast/layer-11.webp")}
],
backstage: [
{name: "Road cases \u2014 right", x: 1490, y: 775, width: 365, height: 315, source: require("../assets/scene/locations/backstage/layer-1.webp")},
{name: "Road cases \u2014 left", x: 100, y: 635, width: 600, height: 519, source: require("../assets/scene/locations/backstage/layer-2.webp")},
{name: "Wardrobe rail", x: 1210, y: 330, width: 665, height: 600, source: require("../assets/scene/locations/backstage/layer-3.webp")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/backstage/layer-4.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/backstage/layer-5.webp")}
],
// Velour, built and rendered in Blender (scripts/blender/velour_rooms.py).
"velour-floor": [
{name: "DJ booth", x: 430, y: 350, width: 1060, height: 575, source: require("../assets/scene/locations/velour-floor/layer-0.webp")},
{name: "Floor", x: 0, y: 735, width: 1920, height: 345, source: require("../assets/scene/locations/velour-floor/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 735, source: require("../assets/scene/locations/velour-floor/layer-2.webp")}
],
'velour-vip': [
{name: "Bottle table", x: 330, y: 440, width: 330, height: 350, source: require("../assets/scene/locations/velour-vip/layer-0.webp")},
{name: "Velvet rope", x: 1205, y: 550, width: 635, height: 205, source: require("../assets/scene/locations/velour-vip/layer-1.webp")},
{name: "Banquette", x: 50, y: 475, width: 1000, height: 275, source: require("../assets/scene/locations/velour-vip/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/velour-vip/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/velour-vip/layer-4.webp")}
],
"police":[{"name": "Booking desk", "x": 0, "y": 270, "width": 630, "height": 795,source:require("../assets/scene/locations/police/layer-0.webp")},{"name": "Water cooler and files", "x": 1510, "y": 275, "width": 410, "height": 680,source:require("../assets/scene/locations/police/layer-1.webp")},{"name": "Floor", "x": 0, "y": 540, "width": 1920, "height": 540,source:require("../assets/scene/locations/police/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 540,source:require("../assets/scene/locations/police/layer-3.webp")}],
"police-cell":[{"name": "Cell bars", "x": 0, "y": 0, "width": 1920, "height": 1080,source:require("../assets/scene/locations/police-cell/layer-0.webp")},{"name": "Floor", "x": 0, "y": 691, "width": 1920, "height": 389,source:require("../assets/scene/locations/police-cell/layer-1.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 691,source:require("../assets/scene/locations/police-cell/layer-2.webp")}],
"courtroom":[{"name": "Counsel table", "x": 0, "y": 430, "width": 520, "height": 650,source:require("../assets/scene/locations/courtroom/layer-0.webp")},{"name": "Gallery bar", "x": 1375, "y": 420, "width": 545, "height": 645,source:require("../assets/scene/locations/courtroom/layer-1.webp")},{"name": "Floor", "x": 0, "y": 540, "width": 1920, "height": 540,source:require("../assets/scene/locations/courtroom/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 540,source:require("../assets/scene/locations/courtroom/layer-3.webp")}],
"courthouse-steps":[{"name": "Press podium", "x": 800, "y": 310, "width": 400, "height": 475,source:require("../assets/scene/locations/courthouse-steps/layer-0.webp")},{"name": "TV camera left", "x": 0, "y": 285, "width": 230, "height": 785,source:require("../assets/scene/locations/courthouse-steps/layer-1.webp")},{"name": "TV camera right", "x": 1730, "y": 330, "width": 190, "height": 750,source:require("../assets/scene/locations/courthouse-steps/layer-2.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/courthouse-steps/layer-3.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/courthouse-steps/layer-4.webp")}],
'yacht-deck': [
{name: "Sun loungers", x: 1283, y: 621, width: 637, height: 315, source: require("../assets/scene/locations/yacht-deck/layer-0.webp")},
{name: "Champagne table", x: 160, y: 582, width: 282, height: 355, source: require("../assets/scene/locations/yacht-deck/layer-1.webp")},
{name: "Floor", x: 0, y: 760, width: 1920, height: 320, source: require("../assets/scene/locations/yacht-deck/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 760, source: require("../assets/scene/locations/yacht-deck/layer-3.webp")}
],
"yacht-salon":[{"name": "Salon sofa", "x": 0, "y": 495, "width": 760, "height": 585,source:require("../assets/scene/locations/yacht-salon/layer-0.webp")},{"name": "Salon bar", "x": 1425, "y": 420, "width": 495, "height": 660,source:require("../assets/scene/locations/yacht-salon/layer-1.webp")},{"name": "Floor", "x": 0, "y": 540, "width": 1920, "height": 540,source:require("../assets/scene/locations/yacht-salon/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 540,source:require("../assets/scene/locations/yacht-salon/layer-3.webp")}],
"jet-cabin": [
{name: "Club seats left", x: 0, y: 380, width: 635, height: 595, source: require("../assets/scene/locations/jet-cabin/layer-0.webp")},
{name: "Club seats right", x: 1330, y: 465, width: 590, height: 515, source: require("../assets/scene/locations/jet-cabin/layer-1.webp")},
{name: "Floor", x: 0, y: 820, width: 1920, height: 260, source: require("../assets/scene/locations/jet-cabin/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 820, source: require("../assets/scene/locations/jet-cabin/layer-3.webp")}
],
"label-lobby": [
{name: "Reception desk", x: 1330, y: 305, width: 590, height: 685, source: require("../assets/scene/locations/label-lobby/layer-0.webp")},
{name: "Signing table", x: 0, y: 615, width: 540, height: 355, source: require("../assets/scene/locations/label-lobby/layer-1.webp")},
{name: "Floor", x: 0, y: 743, width: 1920, height: 337, source: require("../assets/scene/locations/label-lobby/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 743, source: require("../assets/scene/locations/label-lobby/layer-3.webp")}
],
"label-boardroom": [
{name: "Boardroom table", x: 0, y: 450, width: 1920, height: 550, source: require("../assets/scene/locations/label-boardroom/layer-0.webp")},
{name: "Boardroom chairs", x: 260, y: 395, width: 1400, height: 550, source: require("../assets/scene/locations/label-boardroom/layer-1.webp")},
{name: "Floor", x: 0, y: 769, width: 1920, height: 311, source: require("../assets/scene/locations/label-boardroom/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 769, source: require("../assets/scene/locations/label-boardroom/layer-3.webp")}
],
'label-press': [
{name: "Press podium", x: 775, y: 440, width: 370, height: 640, source: require("../assets/scene/locations/label-press/layer-0.webp")},
{name: "Softboxes", x: 0, y: 160, width: 1920, height: 810, source: require("../assets/scene/locations/label-press/layer-1.webp")},
{name: "Press camera", x: 1620, y: 310, width: 300, height: 770, source: require("../assets/scene/locations/label-press/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/label-press/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/label-press/layer-4.webp")}
],
'studio-live': [
{name: "Upright piano", x: 0, y: 505, width: 470, height: 485, source: require("../assets/scene/locations/studio-live/layer-0.webp")},
{name: "Live room mic", x: 1300, y: 315, width: 175, height: 715, source: require("../assets/scene/locations/studio-live/layer-1.webp")},
{name: "Guitar amp", x: 1605, y: 365, width: 315, height: 575, source: require("../assets/scene/locations/studio-live/layer-2.webp")},
{name: "Rug", x: 265, y: 860, width: 1565, height: 220, source: require("../assets/scene/locations/studio-live/layer-3.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/studio-live/layer-4.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/studio-live/layer-5.webp")}
],
'studio-lounge': [
{name: "Lounge sofa", x: 105, y: 560, width: 830, height: 305, source: require("../assets/scene/locations/studio-lounge/layer-0.webp")},
{name: "Lounge table", x: 275, y: 755, width: 490, height: 185, source: require("../assets/scene/locations/studio-lounge/layer-1.webp")},
{name: "Drinks fridge", x: 1620, y: 375, width: 270, height: 480, source: require("../assets/scene/locations/studio-lounge/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/studio-lounge/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/studio-lounge/layer-4.webp")}
],
"club-bar": [
{name: "Bar counter", x: 0, y: 380, width: 1920, height: 635, source: require("../assets/scene/locations/club-bar/layer-0.webp")},
{name: "Bar stools", x: 0, y: 560, width: 1920, height: 495, source: require("../assets/scene/locations/club-bar/layer-1.webp")},
{name: "Floor", x: 0, y: 801, width: 1920, height: 279, source: require("../assets/scene/locations/club-bar/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 801, source: require("../assets/scene/locations/club-bar/layer-3.webp")}
],
'club-door': [
{name: "Velvet rope", x: 260, y: 545, width: 1400, height: 295, source: require("../assets/scene/locations/club-door/layer-0.webp")},
{name: "Street lamp", x: 1850, y: 0, width: 50, height: 810, source: require("../assets/scene/locations/club-door/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/club-door/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/club-door/layer-3.webp")}
],
'events-arrival': [
{name: "Limousine", x: 0, y: 465, width: 820, height: 445, source: require("../assets/scene/locations/events-arrival/layer-0.png")},
{name: "Press barricade", x: 1373, y: 552, width: 547, height: 203, source: require("../assets/scene/locations/events-arrival/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/events-arrival/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/events-arrival/layer-3.webp")}
],
'events-press': [
{name: "Trophy plinth", x: 295, y: 358, width: 225, height: 603, source: require("../assets/scene/locations/events-press/layer-0.webp")},
{name: "Photo riser", x: 1458, y: 330, width: 462, height: 645, source: require("../assets/scene/locations/events-press/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/events-press/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/events-press/layer-3.webp")}
],
'events-table': [
{name: "Gala table", x: 58, y: 515, width: 613, height: 482, source: require("../assets/scene/locations/events-table/layer-0.png")},
{name: "Champagne bucket", x: 1412, y: 495, width: 117, height: 417, source: require("../assets/scene/locations/events-table/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/events-table/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/events-table/layer-3.webp")}
],
'events-afterparty': [
{name: "Champagne tower", x: 0, y: 470, width: 352, height: 527, source: require("../assets/scene/locations/events-afterparty/layer-0.png")},
{name: "Party sofa", x: 1282, y: 602, width: 638, height: 303, source: require("../assets/scene/locations/events-afterparty/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/events-afterparty/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/events-afterparty/layer-3.webp")}
],
'arena-wing': [
{name: "Road cases", x: 0, y: 432, width: 733, height: 503, source: require("../assets/scene/locations/arena-wing/layer-0.webp")},
{name: "Monitor desk", x: 1388, y: 445, width: 532, height: 515, source: require("../assets/scene/locations/arena-wing/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/arena-wing/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/arena-wing/layer-3.webp")}
],
'arena-dressing': [
{name: "Outfit rack", x: 1178, y: 382, width: 605, height: 502, source: require("../assets/scene/locations/arena-dressing/layer-0.png")},
{name: "Makeup chair", x: 477, y: 500, width: 192, height: 393, source: require("../assets/scene/locations/arena-dressing/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/arena-dressing/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/arena-dressing/layer-3.webp")}
],
'arena-crowd': [
{name: "Wedge monitors", x: 80, y: 737, width: 1817, height: 142, source: require("../assets/scene/locations/arena-crowd/layer-0.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/arena-crowd/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/arena-crowd/layer-2.webp")}
],
'arena-soundcheck': [
{name: "FOH desk", x: 0, y: 405, width: 502, height: 560, source: require("../assets/scene/locations/arena-soundcheck/layer-0.webp")},
{name: "Flight case", x: 1483, y: 620, width: 437, height: 318, source: require("../assets/scene/locations/arena-soundcheck/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/arena-soundcheck/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/arena-soundcheck/layer-3.webp")}
],
'backlot-soundstage': [
{name: "Film camera", x: 1223, y: 348, width: 697, height: 610, source: require("../assets/scene/locations/backlot-soundstage/layer-0.png")},
{name: "Director chair", x: 0, y: 493, width: 295, height: 467, source: require("../assets/scene/locations/backlot-soundstage/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/backlot-soundstage/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/backlot-soundstage/layer-3.webp")}
],
'backlot-trailer': [
{name: "Golf cart", x: 1495, y: 327, width: 425, height: 543, source: require("../assets/scene/locations/backlot-trailer/layer-0.webp")},
{name: "Trailer steps", x: 473, y: 623, width: 252, height: 128, source: require("../assets/scene/locations/backlot-trailer/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/backlot-trailer/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/backlot-trailer/layer-3.webp")}
],
'backlot-craft': [
{name: "Craft table", x: 27, y: 578, width: 940, height: 308, source: require("../assets/scene/locations/backlot-craft/layer-0.webp")},
{name: "Coffee cart", x: 1235, y: 490, width: 412, height: 425, source: require("../assets/scene/locations/backlot-craft/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/backlot-craft/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/backlot-craft/layer-3.webp")}
],
'backlot-photo': [
{name: "Strobes", x: 103, y: 53, width: 1703, height: 890, source: require("../assets/scene/locations/backlot-photo/layer-0.webp")},
{name: "Wind machine", x: 1383, y: 577, width: 285, height: 418, source: require("../assets/scene/locations/backlot-photo/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/backlot-photo/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/backlot-photo/layer-3.webp")}
],
'yacht-bow': [
{name: "Bow sunpad", x: 0, y: 76, width: 1920, height: 867, source: require("../assets/scene/locations/yacht-bow/layer-0.png")},
{name: "Windlass", x: 0, y: 76, width: 1920, height: 845, source: require("../assets/scene/locations/yacht-bow/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/yacht-bow/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/yacht-bow/layer-3.webp")}
],
'yacht-hottub': [
{name: "Hot tub", x: 605, y: 635, width: 815, height: 325, source: require("../assets/scene/locations/yacht-hottub/layer-0.webp")},
{name: "Champagne bucket", x: 1660, y: 590, width: 260, height: 380, source: require("../assets/scene/locations/yacht-hottub/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/yacht-hottub/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/yacht-hottub/layer-3.webp")}
],
'yacht-sundeck': [
{name: "Sundeck bar", x: 1305, y: 455, width: 615, height: 470, source: require("../assets/scene/locations/yacht-sundeck/layer-0.webp")},
{name: "Sundeck sofa", x: 10, y: 570, width: 720, height: 330, source: require("../assets/scene/locations/yacht-sundeck/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/yacht-sundeck/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/yacht-sundeck/layer-3.webp")}
],
'jet-galley': [
{name: "Galley counter", x: 1055, y: 470, width: 360, height: 525, source: require("../assets/scene/locations/jet-galley/layer-0.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/jet-galley/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/jet-galley/layer-2.webp")}
],
"jet-stairs": [
{name: "Airstair", x: 540, y: 310, width: 435, height: 510, source: require("../assets/scene/locations/jet-stairs/layer-0.webp")},
{name: "Carpet runner", x: 0, y: 525, width: 1080, height: 555, source: require("../assets/scene/locations/jet-stairs/layer-1.webp")},
{name: "Floor", x: 0, y: 689, width: 1920, height: 391, source: require("../assets/scene/locations/jet-stairs/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 689, source: require("../assets/scene/locations/jet-stairs/layer-3.webp")}
],
'jet-lounge': [
{name: "Lounge divan", x: 380, y: 530, width: 395, height: 475, source: require("../assets/scene/locations/jet-lounge/layer-0.webp")},
{name: "Lounge table", x: 1125, y: 535, width: 300, height: 410, source: require("../assets/scene/locations/jet-lounge/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/jet-lounge/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/jet-lounge/layer-3.webp")}
],
'home-closet': [
{name: "Closet island", x: 1240, y: 530, width: 645, height: 425, source: require("../assets/scene/locations/home-closet/layer-0.webp")},
{name: "Closet mirror", x: 155, y: 260, width: 250, height: 675, source: require("../assets/scene/locations/home-closet/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/home-closet/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/home-closet/layer-3.webp")}
],
'home-studio': [
{name: "Studio desk", x: 915, y: 490, width: 770, height: 450, source: require("../assets/scene/locations/home-studio/layer-0.png")},
{name: "Home mic", x: 475, y: 365, width: 145, height: 590, source: require("../assets/scene/locations/home-studio/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/home-studio/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/home-studio/layer-3.webp")}
],
'home-kitchen': [
{name: "Kitchen island", x: 540, y: 505, width: 1090, height: 420, source: require("../assets/scene/locations/home-kitchen/layer-0.webp")},
{name: "Kitchen stools", x: 685, y: 670, width: 800, height: 285, source: require("../assets/scene/locations/home-kitchen/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/home-kitchen/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/home-kitchen/layer-3.webp")}
],
'home-pool': [
{name: "Pool loungers", x: 0, y: 111, width: 1920, height: 880, source: require("../assets/scene/locations/home-pool/layer-0.png")},
{name: "Pool palms", x: 0, y: 0, width: 1920, height: 691, source: require("../assets/scene/locations/home-pool/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/home-pool/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/home-pool/layer-3.webp")}
],
'home-beach': [
{name: "Bonfire", x: 1351, y: 576, width: 337, height: 328, source: require("../assets/scene/locations/home-beach/layer-0.png")},
{name: "Beach daybed", x: 0, y: 626, width: 761, height: 349, source: require("../assets/scene/locations/home-beach/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/home-beach/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/home-beach/layer-3.webp")}
],
'police-desk': [
{name: "Front desk", x: 840, y: 230, width: 960, height: 680, source: require("../assets/scene/locations/police-desk/layer-0.webp")},
{name: "Waiting bench", x: 0, y: 560, width: 590, height: 330, source: require("../assets/scene/locations/police-desk/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/police-desk/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/police-desk/layer-3.webp")}
],
'police-interview': [
{name: "Interview table", x: 750, y: 575, width: 615, height: 425, source: require("../assets/scene/locations/police-interview/layer-0.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/police-interview/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/police-interview/layer-2.webp")}
],
'police-briefing': [
{name: "Briefing podium", x: 1220, y: 445, width: 340, height: 525, source: require("../assets/scene/locations/police-briefing/layer-0.webp")},
{name: "Traffic cones", x: 0, y: 345, width: 680, height: 595, source: require("../assets/scene/locations/police-briefing/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/police-briefing/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/police-briefing/layer-3.webp")}
],
'court-hallway': [
{name: "Hallway bench", x: 60, y: 520, width: 1800, height: 310, source: require("../assets/scene/locations/court-hallway/layer-0.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/court-hallway/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/court-hallway/layer-2.webp")}
],
'court-witness': [
{name: "Witness box", x: 1190, y: 425, width: 560, height: 505, source: require("../assets/scene/locations/court-witness/layer-0.png")},
{name: "Judge bench", x: 45, y: 360, width: 945, height: 525, source: require("../assets/scene/locations/court-witness/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/court-witness/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/court-witness/layer-3.webp")}
],
'landmark-pier': [
{name: "Dock crates", x: 0, y: 295, width: 1920, height: 721, source: require("../assets/scene/locations/landmark-pier/layer-0.png")},
{name: "Dock lamp", x: 0, y: 0, width: 1920, height: 923, source: require("../assets/scene/locations/landmark-pier/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-pier/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-pier/layer-3.webp")}
],
'landmark-musicshow': [
{name: "Stage cameras", x: 0, y: 425, width: 1920, height: 615, source: require("../assets/scene/locations/landmark-musicshow/layer-0.webp")},
{name: "Fansign table", x: 470, y: 590, width: 980, height: 410, source: require("../assets/scene/locations/landmark-musicshow/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-musicshow/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-musicshow/layer-3.webp")}
],
'landmark-academy': [
{name: "Barre", x: 0, y: 570, width: 1920, height: 85, source: require("../assets/scene/locations/landmark-academy/layer-0.png")},
{name: "Practice speaker", x: 50, y: 575, width: 1820, height: 280, source: require("../assets/scene/locations/landmark-academy/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-academy/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-academy/layer-3.webp")}
],
'landmark-stagedoor': [
{name: "Crowd barrier", x: 0, y: 560, width: 1920, height: 330, source: require("../assets/scene/locations/landmark-stagedoor/layer-0.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-stagedoor/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-stagedoor/layer-2.webp")}
],
'landmark-radio': [
{name: "Radio desk", x: 720, y: 425, width: 950, height: 485, source: require("../assets/scene/locations/landmark-radio/layer-0.png")},
{name: "Live lounge sofa", x: 0, y: 425, width: 565, height: 440, source: require("../assets/scene/locations/landmark-radio/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-radio/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-radio/layer-3.webp")}
],
'landmark-park': [
{name: "Park DJ table", x: 1070, y: 575, width: 770, height: 335, source: require("../assets/scene/locations/landmark-park/layer-0.webp")},
{name: "Park bench", x: 60, y: 590, width: 475, height: 280, source: require("../assets/scene/locations/landmark-park/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-park/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-park/layer-3.webp")}
],
'landmark-market': [
{name: "Merch rack", x: 100, y: 410, width: 610, height: 510, source: require("../assets/scene/locations/landmark-market/layer-0.png")},
{name: "Market counter", x: 1280, y: 510, width: 640, height: 410, source: require("../assets/scene/locations/landmark-market/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-market/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-market/layer-3.webp")}
],
'landmark-karaoke': [
{name: "Karaoke sofa", x: 0, y: 555, width: 1920, height: 400, source: require("../assets/scene/locations/landmark-karaoke/layer-0.webp")},
{name: "Karaoke table", x: 665, y: 705, width: 590, height: 220, source: require("../assets/scene/locations/landmark-karaoke/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-karaoke/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-karaoke/layer-3.webp")}
],
'landmark-convention': [
{name: "Signing table", x: 490, y: 570, width: 940, height: 375, source: require("../assets/scene/locations/landmark-convention/layer-0.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-convention/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-convention/layer-2.webp")}
],
'landmark-opera': [
{name: "Footlights", x: 0, y: 790, width: 1920, height: 65, source: require("../assets/scene/locations/landmark-opera/layer-0.png")},
{name: "Prompter box", x: 820, y: 695, width: 280, height: 185, source: require("../assets/scene/locations/landmark-opera/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-opera/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-opera/layer-3.webp")}
],
'landmark-eiffel': [
{name: "Bistro table", x: 175, y: 590, width: 560, height: 325, source: require("../assets/scene/locations/landmark-eiffel/layer-0.webp")},
{name: "Terrace lamp", x: 1830, y: 0, width: 85, height: 830, source: require("../assets/scene/locations/landmark-eiffel/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-eiffel/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-eiffel/layer-3.webp")}
],
'landmark-shrine': [
{name: "Drum kit", x: 300, y: 430, width: 470, height: 340, source: require("../assets/scene/locations/landmark-shrine/layer-0.png")},
{name: "Horn stands", x: 1190, y: 460, width: 540, height: 300, source: require("../assets/scene/locations/landmark-shrine/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-shrine/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-shrine/layer-3.webp")}
],
'landmark-beach': [
{name: "Sidewalk table", x: 115, y: 606, width: 536, height: 328, source: require("../assets/scene/locations/landmark-beach/layer-0.png")},
{name: "Street lamp", x: 1465, y: 0, width: 73, height: 887, source: require("../assets/scene/locations/landmark-beach/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-beach/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-beach/layer-3.webp")}
],
'landmark-kiosk': [
{name: "Beach kiosk", x: 0, y: 45, width: 690, height: 895, source: require("../assets/scene/locations/landmark-kiosk/layer-0.png")},
{name: "Volleyball net", x: 1135, y: 260, width: 785, height: 560, source: require("../assets/scene/locations/landmark-kiosk/layer-1.png")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-kiosk/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-kiosk/layer-3.webp")}
],
'landmark-baile': [
{name: "Speaker wall", x: 165, y: 400, width: 1590, height: 435, source: require("../assets/scene/locations/landmark-baile/layer-0.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-baile/layer-1.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-baile/layer-2.webp")}
],
'landmark-timessquare': [
{name: "Ticket booth", x: 1405, y: 245, width: 490, height: 645, source: require("../assets/scene/locations/landmark-timessquare/layer-0.png")},
{name: "Red steps", x: 375, y: 305, width: 905, height: 505, source: require("../assets/scene/locations/landmark-timessquare/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-timessquare/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-timessquare/layer-3.webp")}
],
'landmark-apollo': [
{name: "Lucky stump", x: 1530, y: 490, width: 210, height: 390, source: require("../assets/scene/locations/landmark-apollo/layer-0.png")},
{name: "Vintage mic", x: 895, y: 410, width: 130, height: 490, source: require("../assets/scene/locations/landmark-apollo/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-apollo/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-apollo/layer-3.webp")}
],
'landmark-therapy': [
{name: "Therapy sofa", x: 124, y: 570, width: 780, height: 286, source: require("../assets/scene/locations/landmark-therapy/layer-0.webp")},
{name: "Therapist armchair", x: 1536, y: 554, width: 325, height: 357, source: require("../assets/scene/locations/landmark-therapy/layer-1.webp")},
{name: "Side table", x: 1012, y: 714, width: 214, height: 192, source: require("../assets/scene/locations/landmark-therapy/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-therapy/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-therapy/layer-4.webp")}
],
'landmark-wellness-courtyard': [
{name: "Training mats", x: 0, y: 681, width: 801, height: 242, source: require("../assets/scene/locations/landmark-wellness-courtyard/layer-0.webp")},
{name: "Kitchen counter", x: 1162, y: 522, width: 758, height: 344, source: require("../assets/scene/locations/landmark-wellness-courtyard/layer-1.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-wellness-courtyard/layer-2.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-wellness-courtyard/layer-3.webp")}
],
'landmark-wellness-suite': [
{name: "Suite bed", x: 1376, y: 508, width: 544, height: 398, source: require("../assets/scene/locations/landmark-wellness-suite/layer-0.webp")},
{name: "Writing desk", x: 166, y: 326, width: 478, height: 552, source: require("../assets/scene/locations/landmark-wellness-suite/layer-1.webp")},
{name: "Packed bag", x: 1244, y: 740, width: 264, height: 188, source: require("../assets/scene/locations/landmark-wellness-suite/layer-2.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-wellness-suite/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-wellness-suite/layer-4.webp")}
],
'landmark-lantern': [
{name: "Lantern stool", x: 721, y: 579, width: 100, height: 194, source: require("../assets/scene/locations/landmark-lantern/layer-0.webp")},
{name: "Open mic stand", x: 989, y: 456, width: 145, height: 316, source: require("../assets/scene/locations/landmark-lantern/layer-1.webp")},
{name: "Sign-up board", x: 1356, y: 464, width: 327, height: 395, source: require("../assets/scene/locations/landmark-lantern/layer-2.webp")},
{name: "Demo table", x: 0, y: 644, width: 344, height: 296, source: require("../assets/scene/locations/landmark-lantern/layer-3.webp")},
{name: "Floor", x: 0, y: 648, width: 1920, height: 432, source: require("../assets/scene/locations/landmark-lantern/layer-4.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 648, source: require("../assets/scene/locations/landmark-lantern/layer-5.webp")}
],
// Vice City, the Flamingo Room casino (scripts/blender-rooms/vice_rooms.py).
"casino-floor": [
{name: "Roulette table", x: 0, y: 470, width: 730, height: 505, source: require("../assets/scene/locations/casino-floor/layer-0.webp")},
{name: "Card table", x: 1295, y: 520, width: 625, height: 450, source: require("../assets/scene/locations/casino-floor/layer-1.webp")},
{name: "Velvet rope", x: 545, y: 455, width: 830, height: 335, source: require("../assets/scene/locations/casino-floor/layer-2.webp")},
{name: "Floor", x: 0, y: 743, width: 1920, height: 337, source: require("../assets/scene/locations/casino-floor/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 743, source: require("../assets/scene/locations/casino-floor/layer-4.webp")}
],
// Vice City, the Flamingo Room casino (scripts/blender-rooms/vice_rooms.py).
"casino-cardroom": [
{name: "Bottle table", x: 595, y: 0, width: 730, height: 1010, source: require("../assets/scene/locations/casino-cardroom/layer-0.webp")},
{name: "Banquette", x: 0, y: 420, width: 765, height: 550, source: require("../assets/scene/locations/casino-cardroom/layer-1.webp")},
{name: "Velvet rope", x: 1125, y: 470, width: 675, height: 510, source: require("../assets/scene/locations/casino-cardroom/layer-2.webp")},
{name: "Floor", x: 0, y: 790, width: 1920, height: 290, source: require("../assets/scene/locations/casino-cardroom/layer-3.webp")},
{name: "Wall", x: 0, y: 0, width: 1920, height: 790, source: require("../assets/scene/locations/casino-cardroom/layer-4.webp")}
],
"vc-bodyshop":[{"name": "Parked car", "x": 0, "y": 360, "width": 810, "height": 475,source:require("../assets/scene/locations/vc-bodyshop/layer-0.webp")},{"name": "Tool chest", "x": 1500, "y": 400, "width": 420, "height": 395,source:require("../assets/scene/locations/vc-bodyshop/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/vc-bodyshop/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/vc-bodyshop/layer-3.webp")}],
"vc-corner":[{"name": "Pay phone", "x": 45, "y": 275, "width": 355, "height": 495,source:require("../assets/scene/locations/vc-corner/layer-0.webp")},{"name": "Bus bench", "x": 1295, "y": 150, "width": 625, "height": 640,source:require("../assets/scene/locations/vc-corner/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/vc-corner/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/vc-corner/layer-3.webp")}],
"vc-calleocho":[{"name": "Domino table", "x": 0, "y": 515, "width": 560, "height": 345,source:require("../assets/scene/locations/vc-calleocho/layer-0.webp")},{"name": "Planter palm", "x": 1470, "y": 285, "width": 450, "height": 505,source:require("../assets/scene/locations/vc-calleocho/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/vc-calleocho/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/vc-calleocho/layer-3.webp")}],
"vc-garage":[{"name": "Dumpster", "x": 1310, "y": 385, "width": 610, "height": 535,source:require("../assets/scene/locations/vc-garage/layer-0.webp")},{"name": "Oil drums", "x": 0, "y": 465, "width": 505, "height": 470,source:require("../assets/scene/locations/vc-garage/layer-1.webp")},{"name": "Floor", "x": 0, "y": 680, "width": 1920, "height": 400,source:require("../assets/scene/locations/vc-garage/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 680,source:require("../assets/scene/locations/vc-garage/layer-3.webp")}],
"vc-motel":[{"name": "Ice machine", "x": 0, "y": 345, "width": 335, "height": 470,source:require("../assets/scene/locations/vc-motel/layer-0.webp")},{"name": "Lounger", "x": 1380, "y": 475, "width": 540, "height": 415,source:require("../assets/scene/locations/vc-motel/layer-1.webp")},{"name": "Floor", "x": 0, "y": 640, "width": 1920, "height": 440,source:require("../assets/scene/locations/vc-motel/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 640,source:require("../assets/scene/locations/vc-motel/layer-3.webp")}],
"vc-warehouse":[{"name": "Crates", "x": 1470, "y": 320, "width": 450, "height": 595,source:require("../assets/scene/locations/vc-warehouse/layer-0.webp")},{"name": "Forklift", "x": 0, "y": 135, "width": 530, "height": 700,source:require("../assets/scene/locations/vc-warehouse/layer-1.webp")},{"name": "Floor", "x": 0, "y": 660, "width": 1920, "height": 420,source:require("../assets/scene/locations/vc-warehouse/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 660,source:require("../assets/scene/locations/vc-warehouse/layer-3.webp")}],
"vc-wynwood":[{"name": "Paint ladder", "x": 0, "y": 265, "width": 595, "height": 545,source:require("../assets/scene/locations/vc-wynwood/layer-0.webp")},{"name": "Pallet stack", "x": 1500, "y": 505, "width": 420, "height": 300,source:require("../assets/scene/locations/vc-wynwood/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/vc-wynwood/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/vc-wynwood/layer-3.webp")}],
"gl-awards":[{"name": "Podium", "x": 20, "y": 345, "width": 405, "height": 545,source:require("../assets/scene/locations/gl-awards/layer-0.webp")},{"name": "Trophies", "x": 1410, "y": 350, "width": 510, "height": 540,source:require("../assets/scene/locations/gl-awards/layer-1.webp")},{"name": "Floor", "x": 0, "y": 676, "width": 1920, "height": 404,source:require("../assets/scene/locations/gl-awards/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 676,source:require("../assets/scene/locations/gl-awards/layer-3.webp")}],
"gl-convention":[{"name": "Demo kiosk", "x": 0, "y": 290, "width": 365, "height": 500,source:require("../assets/scene/locations/gl-convention/layer-0.webp")},{"name": "Merch table", "x": 1510, "y": 400, "width": 410, "height": 420,source:require("../assets/scene/locations/gl-convention/layer-1.webp")},{"name": "Floor", "x": 0, "y": 644, "width": 1920, "height": 436,source:require("../assets/scene/locations/gl-convention/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 644,source:require("../assets/scene/locations/gl-convention/layer-3.webp")}],
"gl-pitch":[{"name": "Bench", "x": 1555, "y": 510, "width": 365, "height": 255,source:require("../assets/scene/locations/gl-pitch/layer-0.webp")},{"name": "Balls", "x": 25, "y": 625, "width": 430, "height": 145,source:require("../assets/scene/locations/gl-pitch/layer-1.webp")},{"name": "Floor", "x": 0, "y": 627, "width": 1920, "height": 453,source:require("../assets/scene/locations/gl-pitch/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 627,source:require("../assets/scene/locations/gl-pitch/layer-3.webp")}],
"gl-ring":[{"name": "Red corner", "x": 200, "y": 510, "width": 390, "height": 235,source:require("../assets/scene/locations/gl-ring/layer-0.webp")},{"name": "Ringside camera", "x": 1460, "y": 310, "width": 240, "height": 445,source:require("../assets/scene/locations/gl-ring/layer-1.webp")},{"name": "Floor", "x": 0, "y": 689, "width": 1920, "height": 391,source:require("../assets/scene/locations/gl-ring/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 689,source:require("../assets/scene/locations/gl-ring/layer-3.webp")}],
"gl-setup":[{name:"Bed",x:0,y:570,width:660,height:510,source:require("../assets/scene/locations/gl-setup/layer-0.webp")},{name:"Desk",x:1280,y:350,width:640,height:730,source:require("../assets/scene/locations/gl-setup/layer-1.webp")},{name:"Floor",x:0,y:785,width:1920,height:295,source:require("../assets/scene/locations/gl-setup/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:785,source:require("../assets/scene/locations/gl-setup/layer-3.webp")}],
"gl-studio":[{"name": "Couch", "x": 1180, "y": 470, "width": 740, "height": 465,source:require("../assets/scene/locations/gl-studio/layer-0.webp")},{"name": "Cameras", "x": 0, "y": 335, "width": 790, "height": 630,source:require("../assets/scene/locations/gl-studio/layer-1.webp")},{"name": "Floor", "x": 0, "y": 713, "width": 1920, "height": 367,source:require("../assets/scene/locations/gl-studio/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 713,source:require("../assets/scene/locations/gl-studio/layer-3.webp")}],
"gl-wynwood":[{"name": "Paint ladder", "x": 95, "y": 190, "width": 440, "height": 565,source:require("../assets/scene/locations/gl-wynwood/layer-0.webp")},{"name": "Bench", "x": 1145, "y": 425, "width": 775, "height": 345,source:require("../assets/scene/locations/gl-wynwood/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/gl-wynwood/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/gl-wynwood/layer-3.webp")}],
"gl-calleocho":[{"name": "Rooster statue", "x": 0, "y": 410, "width": 360, "height": 360,source:require("../assets/scene/locations/gl-calleocho/layer-0.webp")},{"name": "Fruit stand", "x": 1385, "y": 210, "width": 535, "height": 685,source:require("../assets/scene/locations/gl-calleocho/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/gl-calleocho/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/gl-calleocho/layer-3.webp")}],
"gl-bodyshop":[{"name": "Coupe", "x": 0, "y": 360, "width": 620, "height": 545,source:require("../assets/scene/locations/gl-bodyshop/layer-0.webp")},{"name": "Tyre rack", "x": 1495, "y": 240, "width": 425, "height": 600,source:require("../assets/scene/locations/gl-bodyshop/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/gl-bodyshop/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/gl-bodyshop/layer-3.webp")}],
"gl-sandwich":[{"name": "Counter stools", "x": 0, "y": 425, "width": 715, "height": 440,source:require("../assets/scene/locations/gl-sandwich/layer-0.webp")},{"name": "Scooter", "x": 1540, "y": 505, "width": 380, "height": 370,source:require("../assets/scene/locations/gl-sandwich/layer-1.webp")},{"name": "Floor", "x": 0, "y": 700, "width": 1920, "height": 380,source:require("../assets/scene/locations/gl-sandwich/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 700,source:require("../assets/scene/locations/gl-sandwich/layer-3.webp")}],
"sl-bayfront":[{"name": "Fountain", "x": 0, "y": 380, "width": 545, "height": 455,source:require("../assets/scene/locations/sl-bayfront/layer-0.webp")},{"name": "Bench", "x": 1525, "y": 630, "width": 395, "height": 140,source:require("../assets/scene/locations/sl-bayfront/layer-1.webp")},{"name": "Floor", "x": 0, "y": 689, "width": 1920, "height": 391,source:require("../assets/scene/locations/sl-bayfront/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 689,source:require("../assets/scene/locations/sl-bayfront/layer-3.webp")}],
"sl-birdbowl":[{"name": "Ball return", "x": 0, "y": 475, "width": 465, "height": 470,source:require("../assets/scene/locations/sl-birdbowl/layer-0.webp")},{"name": "Console", "x": 1505, "y": 365, "width": 415, "height": 545,source:require("../assets/scene/locations/sl-birdbowl/layer-1.webp")},{"name": "Floor", "x": 0, "y": 600, "width": 1920, "height": 480,source:require("../assets/scene/locations/sl-birdbowl/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 600,source:require("../assets/scene/locations/sl-birdbowl/layer-3.webp")}],
"sl-crandon":[{"name": "Net", "x": 0, "y": 330, "width": 795, "height": 445,source:require("../assets/scene/locations/sl-crandon/layer-0.webp")},{"name": "Paddleboards", "x": 1555, "y": 0, "width": 365, "height": 455,source:require("../assets/scene/locations/sl-crandon/layer-1.webp")},{"name": "Floor", "x": 0, "y": 627, "width": 1920, "height": 453,source:require("../assets/scene/locations/sl-crandon/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 627,source:require("../assets/scene/locations/sl-crandon/layer-3.webp")}],
"sl-designdistrict":[{"name": "Bench", "x": 0, "y": 475, "width": 490, "height": 300,source:require("../assets/scene/locations/sl-designdistrict/layer-0.webp")},{"name": "Sneaker boxes", "x": 1615, "y": 545, "width": 280, "height": 225,source:require("../assets/scene/locations/sl-designdistrict/layer-1.webp")},{"name": "Floor", "x": 0, "y": 683, "width": 1920, "height": 397,source:require("../assets/scene/locations/sl-designdistrict/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 683,source:require("../assets/scene/locations/sl-designdistrict/layer-3.webp")}],
"sl-edgewater":[{"name": "Couch", "x": 1220, "y": 465, "width": 700, "height": 360,source:require("../assets/scene/locations/sl-edgewater/layer-0.webp")},{"name": "Cameras", "x": 0, "y": 415, "width": 750, "height": 540,source:require("../assets/scene/locations/sl-edgewater/layer-1.webp")},{"name": "Floor", "x": 0, "y": 720, "width": 1920, "height": 360,source:require("../assets/scene/locations/sl-edgewater/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 720,source:require("../assets/scene/locations/sl-edgewater/layer-3.webp")}],
"sl-frost":[{"name": "Bench", "x": 0, "y": 615, "width": 510, "height": 280,source:require("../assets/scene/locations/sl-frost/layer-0.webp")},{"name": "Ring light", "x": 1645, "y": 230, "width": 275, "height": 680,source:require("../assets/scene/locations/sl-frost/layer-1.webp")},{"name": "Floor", "x": 0, "y": 689, "width": 1920, "height": 391,source:require("../assets/scene/locations/sl-frost/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 689,source:require("../assets/scene/locations/sl-frost/layer-3.webp")}],
"sl-grovehouse":[{"name": "Ring light", "x": 0, "y": 145, "width": 105, "height": 625,source:require("../assets/scene/locations/sl-grovehouse/layer-0.webp")},{"name": "Loungers", "x": 1450, "y": 580, "width": 470, "height": 225,source:require("../assets/scene/locations/sl-grovehouse/layer-1.webp")},{"name": "Floor", "x": 0, "y": 664, "width": 1920, "height": 416,source:require("../assets/scene/locations/sl-grovehouse/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 664,source:require("../assets/scene/locations/sl-grovehouse/layer-3.webp")}],
"sl-gym":[{"name": "Heavy bags", "x": 0, "y": 10, "width": 410, "height": 625,source:require("../assets/scene/locations/sl-gym/layer-0.webp")},{"name": "Bench", "x": 1495, "y": 510, "width": 425, "height": 380,source:require("../assets/scene/locations/sl-gym/layer-1.webp")},{"name": "Floor", "x": 0, "y": 689, "width": 1920, "height": 391,source:require("../assets/scene/locations/sl-gym/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 689,source:require("../assets/scene/locations/sl-gym/layer-3.webp")}],
"sl-jungleisland":[{"name": "Parrot perch", "x": 0, "y": 320, "width": 315, "height": 520,source:require("../assets/scene/locations/sl-jungleisland/layer-0.webp")},{"name": "Feed cart", "x": 1390, "y": 215, "width": 530, "height": 625,source:require("../assets/scene/locations/sl-jungleisland/layer-1.webp")},{"name": "Floor", "x": 0, "y": 664, "width": 1920, "height": 416,source:require("../assets/scene/locations/sl-jungleisland/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 664,source:require("../assets/scene/locations/sl-jungleisland/layer-3.webp")}],
"sl-loandepot":[{"name": "Rail", "x": 0, "y": 425, "width": 1920, "height": 360,source:require("../assets/scene/locations/sl-loandepot/layer-0.webp")},{"name": "Floor", "x": 0, "y": 600, "width": 1920, "height": 480,source:require("../assets/scene/locations/sl-loandepot/layer-1.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 600,source:require("../assets/scene/locations/sl-loandepot/layer-2.webp")}],
"sl-metromover":[{"name": "Poles", "x": 0, "y": 5, "width": 1920, "height": 1075,source:require("../assets/scene/locations/sl-metromover/layer-0.webp")},{"name": "Seat", "x": 0, "y": 585, "width": 355, "height": 495,source:require("../assets/scene/locations/sl-metromover/layer-1.webp")},{"name": "Floor", "x": 0, "y": 927, "width": 1920, "height": 153,source:require("../assets/scene/locations/sl-metromover/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 927,source:require("../assets/scene/locations/sl-metromover/layer-3.webp")}],
"sl-mia":[{"name": "Suitcases", "x": 0, "y": 530, "width": 490, "height": 355,source:require("../assets/scene/locations/sl-mia/layer-0.webp")},{"name": "Ring light", "x": 1780, "y": 230, "width": 140, "height": 675,source:require("../assets/scene/locations/sl-mia/layer-1.webp")},{"name": "Floor", "x": 0, "y": 627, "width": 1920, "height": 453,source:require("../assets/scene/locations/sl-mia/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 627,source:require("../assets/scene/locations/sl-mia/layer-3.webp")}],
"sl-speedway":[{"name": "Race car", "x": 0, "y": 450, "width": 740, "height": 490,source:require("../assets/scene/locations/sl-speedway/layer-0.webp")},{"name": "Tyres", "x": 1555, "y": 515, "width": 365, "height": 350,source:require("../assets/scene/locations/sl-speedway/layer-1.webp")},{"name": "Floor", "x": 0, "y": 627, "width": 1920, "height": 453,source:require("../assets/scene/locations/sl-speedway/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 627,source:require("../assets/scene/locations/sl-speedway/layer-3.webp")}],
"sl-umiami":[{"name": "Bench", "x": 0, "y": 540, "width": 445, "height": 235,source:require("../assets/scene/locations/sl-umiami/layer-0.webp")},{"name": "Bike rack", "x": 1635, "y": 575, "width": 285, "height": 190,source:require("../assets/scene/locations/sl-umiami/layer-1.webp")},{"name": "Floor", "x": 0, "y": 644, "width": 1920, "height": 436,source:require("../assets/scene/locations/sl-umiami/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 644,source:require("../assets/scene/locations/sl-umiami/layer-3.webp")}],
"sl-venetianpool":[{"name": "Umbrella 0", "x": 0, "y": 190, "width": 555, "height": 620,source:require("../assets/scene/locations/sl-venetianpool/layer-0.webp")},{"name": "Umbrella 1", "x": 1525, "y": 190, "width": 395, "height": 575,source:require("../assets/scene/locations/sl-venetianpool/layer-1.webp")},{"name": "Floor", "x": 0, "y": 644, "width": 1920, "height": 436,source:require("../assets/scene/locations/sl-venetianpool/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 644,source:require("../assets/scene/locations/sl-venetianpool/layer-3.webp")}],
"sl-versailles":[{"name": "Tables", "x": 0, "y": 490, "width": 555, "height": 385,source:require("../assets/scene/locations/sl-versailles/layer-0.webp")},{"name": "Queue", "x": 1485, "y": 505, "width": 435, "height": 275,source:require("../assets/scene/locations/sl-versailles/layer-1.webp")},{"name": "Floor", "x": 0, "y": 683, "width": 1920, "height": 397,source:require("../assets/scene/locations/sl-versailles/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 683,source:require("../assets/scene/locations/sl-versailles/layer-3.webp")}],
"sl-vizcaya":[{"name": "Urn", "x": 0, "y": 235, "width": 330, "height": 550,source:require("../assets/scene/locations/sl-vizcaya/layer-0.webp")},{"name": "Photo kit", "x": 1725, "y": 410, "width": 195, "height": 380,source:require("../assets/scene/locations/sl-vizcaya/layer-1.webp")},{"name": "Floor", "x": 0, "y": 664, "width": 1920, "height": 416,source:require("../assets/scene/locations/sl-vizcaya/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 664,source:require("../assets/scene/locations/sl-vizcaya/layer-3.webp")}],
"sl-worldcenter":[{"name": "Ring light", "x": 0, "y": 145, "width": 215, "height": 660,source:require("../assets/scene/locations/sl-worldcenter/layer-0.webp")},{"name": "Planter", "x": 1480, "y": 0, "width": 440, "height": 920,source:require("../assets/scene/locations/sl-worldcenter/layer-1.webp")},{"name": "Floor", "x": 0, "y": 678, "width": 1920, "height": 402,source:require("../assets/scene/locations/sl-worldcenter/layer-2.webp")},{"name": "Wall", "x": 0, "y": 0, "width": 1920, "height": 678,source:require("../assets/scene/locations/sl-worldcenter/layer-3.webp")}],
"sl-club":[{name:"Cabaret table",x:0,y:485,width:620,height:515,source:require("../assets/scene/locations/sl-club/layer-0.webp")},{name:"Gwent table",x:1300,y:470,width:575,height:495,source:require("../assets/scene/locations/sl-club/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../assets/scene/locations/sl-club/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../assets/scene/locations/sl-club/layer-3.webp")}],
"sl-arsht":[{name:"Lance rack",x:45,y:0,width:585,height:815,source:require("../assets/scene/locations/sl-arsht/layer-0.webp")},{name:"Banner stand",x:1390,y:0,width:530,height:820,source:require("../assets/scene/locations/sl-arsht/layer-1.webp")},{name:"Floor",x:0,y:600,width:1920,height:480,source:require("../assets/scene/locations/sl-arsht/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:600,source:require("../assets/scene/locations/sl-arsht/layer-3.webp")}],
"sl-court":[{name:"Council chair",x:0,y:265,width:620,height:685,source:require("../assets/scene/locations/sl-court/layer-0.webp")},{name:"Brazier",x:1385,y:290,width:410,height:625,source:require("../assets/scene/locations/sl-court/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../assets/scene/locations/sl-court/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../assets/scene/locations/sl-court/layer-3.webp")}],
"sl-police":[{name:"Spear rack",x:30,y:135,width:595,height:780,source:require("../assets/scene/locations/sl-police/layer-0.webp")},{name:"Duty table",x:1205,y:425,width:680,height:575,source:require("../assets/scene/locations/sl-police/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../assets/scene/locations/sl-police/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../assets/scene/locations/sl-police/layer-3.webp")}],
"sl-yacht":[{name:"Swan prow",x:0,y:200,width:505,height:660,source:require("../assets/scene/locations/sl-yacht/layer-0.webp")},{name:"Rope and chest",x:1330,y:595,width:475,height:465,source:require("../assets/scene/locations/sl-yacht/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../assets/scene/locations/sl-yacht/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../assets/scene/locations/sl-yacht/layer-3.webp")}],
"fw-bree":[{name:"Booth table",x:0,y:465,width:695,height:570,source:require("../assets/scene/locations/fw-bree/layer-0.webp")},{name:"Ale barrels",x:1200,y:475,width:710,height:485,source:require("../assets/scene/locations/fw-bree/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../assets/scene/locations/fw-bree/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../assets/scene/locations/fw-bree/layer-3.webp")}],
"fw-cairparavel":[{name:"Banner stand",x:40,y:0,width:340,height:915,source:require("../assets/scene/locations/fw-cairparavel/layer-0.webp")},{name:"Brazier",x:1390,y:290,width:290,height:615,source:require("../assets/scene/locations/fw-cairparavel/layer-1.webp")},{name:"Floor",x:0,y:612,width:1920,height:468,source:require("../assets/scene/locations/fw-cairparavel/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:612,source:require("../assets/scene/locations/fw-cairparavel/layer-3.webp")}],
"fw-castleblack":[{name:"Mess table",x:0,y:490,width:835,height:545,source:require("../assets/scene/locations/fw-castleblack/layer-0.webp")},{name:"Barrels",x:1220,y:255,width:645,height:730,source:require("../assets/scene/locations/fw-castleblack/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../assets/scene/locations/fw-castleblack/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../assets/scene/locations/fw-castleblack/layer-3.webp")}],
"fw-hobbiton":[{name:"Table",x:0,y:520,width:695,height:560,source:require("../assets/scene/locations/fw-hobbiton/layer-0.webp")},{name:"Barrels",x:1185,y:315,width:700,height:705,source:require("../assets/scene/locations/fw-hobbiton/layer-1.webp")},{name:"Floor",x:0,y:720,width:1920,height:360,source:require("../assets/scene/locations/fw-hobbiton/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:720,source:require("../assets/scene/locations/fw-hobbiton/layer-3.webp")}],
"fw-hogsmeade":[{name:"Snug table",x:0,y:490,width:690,height:565,source:require("../assets/scene/locations/fw-hogsmeade/layer-0.webp")},{name:"Barrels",x:1170,y:490,width:690,height:485,source:require("../assets/scene/locations/fw-hogsmeade/layer-1.webp")},{name:"Floor",x:0,y:704,width:1920,height:376,source:require("../assets/scene/locations/fw-hogsmeade/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:704,source:require("../assets/scene/locations/fw-hogsmeade/layer-3.webp")}],
"fw-hogwarts":[{name:"House table",x:0,y:350,width:710,height:730,source:require("../assets/scene/locations/fw-hogwarts/layer-0.webp")},{name:"Owl lectern",x:1375,y:265,width:410,height:655,source:require("../assets/scene/locations/fw-hogwarts/layer-1.webp")},{name:"Floor",x:0,y:542,width:1920,height:538,source:require("../assets/scene/locations/fw-hogwarts/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:542,source:require("../assets/scene/locations/fw-hogwarts/layer-3.webp")}],
"fw-kaermorhen":[{name:"Training dummy",x:160,y:305,width:640,height:510,source:require("../assets/scene/locations/fw-kaermorhen/layer-0.webp")},{name:"Weapon rack",x:1265,y:140,width:655,height:790,source:require("../assets/scene/locations/fw-kaermorhen/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-kaermorhen/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-kaermorhen/layer-3.webp")}],
"fw-kingslanding":[{name:"Armourer stall",x:0,y:70,width:755,height:880,source:require("../assets/scene/locations/fw-kingslanding/layer-0.webp")},{name:"Anvil",x:1295,y:180,width:580,height:770,source:require("../assets/scene/locations/fw-kingslanding/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-kingslanding/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-kingslanding/layer-3.webp")}],
"fw-lanternwaste":[{name:"Snowy pine",x:0,y:0,width:580,height:845,source:require("../assets/scene/locations/fw-lanternwaste/layer-0.webp")},{name:"Lamp-post",x:1405,y:0,width:315,height:845,source:require("../assets/scene/locations/fw-lanternwaste/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-lanternwaste/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-lanternwaste/layer-3.webp")}],
"fw-minastirith":[{name:"Stone bench",x:20,y:645,width:685,height:160,source:require("../assets/scene/locations/fw-minastirith/layer-0.webp")},{name:"Fountain",x:1210,y:345,width:710,height:455,source:require("../assets/scene/locations/fw-minastirith/layer-1.webp")},{name:"Floor",x:0,y:612,width:1920,height:468,source:require("../assets/scene/locations/fw-minastirith/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:612,source:require("../assets/scene/locations/fw-minastirith/layer-3.webp")}],
"fw-mountdoom":[{name:"Rocks left",x:0,y:495,width:720,height:525,source:require("../assets/scene/locations/fw-mountdoom/layer-0.webp")},{name:"Rocks right",x:1230,y:465,width:690,height:550,source:require("../assets/scene/locations/fw-mountdoom/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-mountdoom/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-mountdoom/layer-3.webp")}],
"fw-rivendell":[{name:"Lectern",x:90,y:385,width:395,height:425,source:require("../assets/scene/locations/fw-rivendell/layer-0.webp")},{name:"Elven bench",x:1335,y:400,width:585,height:390,source:require("../assets/scene/locations/fw-rivendell/layer-1.webp")},{name:"Floor",x:0,y:664,width:1920,height:416,source:require("../assets/scene/locations/fw-rivendell/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:664,source:require("../assets/scene/locations/fw-rivendell/layer-3.webp")}],
"fw-winterfell":[{name:"Long table",x:0,y:485,width:825,height:540,source:require("../assets/scene/locations/fw-winterfell/layer-0.webp")},{name:"Weapon rack",x:1290,y:125,width:605,height:800,source:require("../assets/scene/locations/fw-winterfell/layer-1.webp")},{name:"Floor",x:0,y:644,width:1920,height:436,source:require("../assets/scene/locations/fw-winterfell/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:644,source:require("../assets/scene/locations/fw-winterfell/layer-3.webp")}],
"fw-novigrad":[{name:"Fruit stall",x:0,y:155,width:755,height:785,source:require("../assets/scene/locations/fw-novigrad/layer-0.webp")},{name:"Notice board",x:1205,y:160,width:710,height:745,source:require("../assets/scene/locations/fw-novigrad/layer-1.webp")},{name:"Floor",x:0,y:600,width:1920,height:480,source:require("../assets/scene/locations/fw-novigrad/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:600,source:require("../assets/scene/locations/fw-novigrad/layer-3.webp")}],
"fw-bedchamber":[{name:"Four-poster bed",x:0,y:0,width:800,height:1080,source:require("../assets/scene/locations/fw-bedchamber/layer-0.webp")},{name:"Wardrobe",x:1420,y:115,width:500,height:905,source:require("../assets/scene/locations/fw-bedchamber/layer-1.webp")},{name:"Floor",x:0,y:760,width:1920,height:320,source:require("../assets/scene/locations/fw-bedchamber/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:760,source:require("../assets/scene/locations/fw-bedchamber/layer-3.webp")}],
"fw-dungeon":[{name:"Gaoler's stool",x:90,y:675,width:710,height:330,source:require("../assets/scene/locations/fw-dungeon/layer-0.webp")},{name:"Key board",x:1360,y:185,width:535,height:835,source:require("../assets/scene/locations/fw-dungeon/layer-1.webp")},{name:"Floor",x:0,y:760,width:1920,height:320,source:require("../assets/scene/locations/fw-dungeon/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:760,source:require("../assets/scene/locations/fw-dungeon/layer-3.webp")}],
"fw-feasthall":[{name:"Feast table",x:0,y:355,width:705,height:675,source:require("../assets/scene/locations/fw-feasthall/layer-0.webp")},{name:"Wine barrels",x:1305,y:275,width:575,height:700,source:require("../assets/scene/locations/fw-feasthall/layer-1.webp")},{name:"Floor",x:0,y:580,width:1920,height:500,source:require("../assets/scene/locations/fw-feasthall/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:580,source:require("../assets/scene/locations/fw-feasthall/layer-3.webp")}],
"fw-godswood":[{name:"Old oak",x:0,y:0,width:1125,height:1040,source:require("../assets/scene/locations/fw-godswood/layer-0.webp")},{name:"Standing stone",x:1300,y:220,width:620,height:710,source:require("../assets/scene/locations/fw-godswood/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-godswood/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-godswood/layer-3.webp")}],
"fw-keepsteps":[{name:"Brazier left",x:75,y:370,width:495,height:580,source:require("../assets/scene/locations/fw-keepsteps/layer-0.webp")},{name:"Brazier right",x:1355,y:370,width:480,height:570,source:require("../assets/scene/locations/fw-keepsteps/layer-1.webp")},{name:"Floor",x:0,y:600,width:1920,height:480,source:require("../assets/scene/locations/fw-keepsteps/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:600,source:require("../assets/scene/locations/fw-keepsteps/layer-3.webp")}],
"fw-kitchen":[{name:"Kitchen table",x:0,y:450,width:745,height:565,source:require("../assets/scene/locations/fw-kitchen/layer-0.webp")},{name:"Barrels and sacks",x:1265,y:480,width:645,height:520,source:require("../assets/scene/locations/fw-kitchen/layer-1.webp")},{name:"Floor",x:0,y:720,width:1920,height:360,source:require("../assets/scene/locations/fw-kitchen/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:720,source:require("../assets/scene/locations/fw-kitchen/layer-3.webp")}],
"fw-market":[{name:"Fishmonger's stall",x:0,y:0,width:800,height:1000,source:require("../assets/scene/locations/fw-market/layer-0.webp")},{name:"Crates and sacks",x:1120,y:395,width:775,height:600,source:require("../assets/scene/locations/fw-market/layer-1.webp")},{name:"Floor",x:0,y:589,width:1920,height:491,source:require("../assets/scene/locations/fw-market/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:589,source:require("../assets/scene/locations/fw-market/layer-3.webp")}],
"fw-musicroom":[{name:"Music stand",x:90,y:345,width:545,height:670,source:require("../assets/scene/locations/fw-musicroom/layer-0.webp")},{name:"Stool and lute",x:1320,y:385,width:415,height:650,source:require("../assets/scene/locations/fw-musicroom/layer-1.webp")},{name:"Floor",x:0,y:785,width:1920,height:295,source:require("../assets/scene/locations/fw-musicroom/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:785,source:require("../assets/scene/locations/fw-musicroom/layer-3.webp")}],
"fw-pavilion":[{name:"Writing table",x:1295,y:465,width:625,height:525,source:require("../assets/scene/locations/fw-pavilion/layer-0.webp")},{name:"Armour stand",x:5,y:205,width:710,height:725,source:require("../assets/scene/locations/fw-pavilion/layer-1.webp")},{name:"Floor",x:0,y:760,width:1920,height:320,source:require("../assets/scene/locations/fw-pavilion/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:760,source:require("../assets/scene/locations/fw-pavilion/layer-3.webp")}],
"fw-procession":[{name:"Banner pole",x:0,y:0,width:350,height:995,source:require("../assets/scene/locations/fw-procession/layer-0.webp")},{name:"Torch stand",x:1340,y:375,width:515,height:610,source:require("../assets/scene/locations/fw-procession/layer-1.webp")},{name:"Floor",x:0,y:580,width:1920,height:500,source:require("../assets/scene/locations/fw-procession/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:580,source:require("../assets/scene/locations/fw-procession/layer-3.webp")}],
"fw-royalbox":[{name:"Herald's lectern",x:10,y:410,width:435,height:465,source:require("../assets/scene/locations/fw-royalbox/layer-0.webp")},{name:"Brazier",x:1350,y:370,width:490,height:460,source:require("../assets/scene/locations/fw-royalbox/layer-1.webp")},{name:"Floor",x:0,y:627,width:1920,height:453,source:require("../assets/scene/locations/fw-royalbox/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:627,source:require("../assets/scene/locations/fw-royalbox/layer-3.webp")}],
"fw-stables":[{name:"Anvil and tack",x:0,y:250,width:550,height:735,source:require("../assets/scene/locations/fw-stables/layer-0.webp")},{name:"Cart",x:1205,y:400,width:715,height:605,source:require("../assets/scene/locations/fw-stables/layer-1.webp")},{name:"Floor",x:0,y:689,width:1920,height:391,source:require("../assets/scene/locations/fw-stables/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:689,source:require("../assets/scene/locations/fw-stables/layer-3.webp")}],
"fw-study":[{name:"Reading desk",x:0,y:465,width:740,height:585,source:require("../assets/scene/locations/fw-study/layer-0.webp")},{name:"Scroll rack",x:1335,y:360,width:525,height:640,source:require("../assets/scene/locations/fw-study/layer-1.webp")},{name:"Floor",x:0,y:760,width:1920,height:320,source:require("../assets/scene/locations/fw-study/layer-2.webp")},{name:"Wall",x:0,y:0,width:1920,height:760,source:require("../assets/scene/locations/fw-study/layer-3.webp")}],
};
