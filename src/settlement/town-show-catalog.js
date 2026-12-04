// Format: name | district | moving set piece | supporting scene | what you see.
// Production names aren't put into the HUD; this copy is for the review gallery.
const districts={i:'industry',h:'residential',f:'agriculture',r:'entertainment',
  e:'education',t:'commerce',n:'environment',c:'healthcare'};
const rows={
shared:`
Bubble Break|r|bubbles|play|A tumble of soap bubbles leads a little jumping game.
The Longest Scarf|h|ribbon|line|Two neighbors try to keep a ridiculously long scarf off the grass.
Seed Swap|n|sprout|market|Seedlings take turns unfurling beside the exchange baskets.
Cloud Shadow|f|cloud|quiet|A fluffy cloud rolls a soft shadow across the grass.
Paint Pot Mix-Up|r|palette|work|Three paint colors meet on an easel and turn into a new picture.
Picnic Patch|h|basket|picnic|A picnic blanket unfolds around a stack of packed lunches.
One More Page|e|book|quiet|A giant picture book slowly turns a page for two readers.
The Wobbly Stack|t|stack|work|A crate tower rises, wobbles, and comes safely back down.
Ribbon Relay|r|flags|parade|Bright pennants pass a little stand as two runners swap places.
Berry Basket Race|f|berries|parade|Berry baskets trundle around a miniature harvest course.
Bell and Echo|e|bell|lesson|Two bells swing back and forth with a visible ripple between them.
Pebble Balance|n|stones|quiet|Smooth river stones wobble into a tall balance sculpture.
Mug Circle|h|cups|picnic|Mugs rise for a toast on a little picnic table.
Puddle Hop|c|water|play|Ripples fan out as jumpers take turns at a shallow puddle.
Wind Sock Surprise|f|windsock|line|A silly striped windsock points out a gust changing direction.
Sunflower Turn|n|flowers|lesson|Sunflower heads turn together to follow a moving spot of sun.
Puzzle on the Lawn|e|tiles|lesson|Chunky puzzle tiles slide together into a town crest.
The Spare Sock Parade|h|socks|parade|Mismatched socks wave from a very short parade line.
Friendship Arch|c|arch|picnic|Two decorated halves meet over a patch of flowers.
Thank-You Garland|i|garland|work|A garland unrolls above the helpers’ workbench.
`,
forest:`
Firefly Hollow|n|fireflies|quiet|Little amber lights emerge and circle an old stump.
Acorn Roll|f|acorns|play|Big capped acorns roll down two bark tracks.
Leaf Boat Regatta|n|leafboats|lesson|Folded green leaf boats glide around a blue demonstration basin.
Mushroom Circle|n|mushrooms|quiet|Spotted woodland mushrooms rise through the moss in a circle.
The Giant Pinecone|i|pinecone|work|A pinecone the size of a barrel slowly opens its scales.
Woodland Puppet Play|r|puppets|stage|Two carved woodland puppets peek up from a bark theater.
Rain Drum Lesson|e|drums|lesson|Raindrops make alternating ripple patterns on hollow drums.
Clay Prints|i|prints|work|Clay stamps press different marks into three tiles.
The Feather Quill|e|quill|quiet|A feather traces a pale ink line across a long parchment.
Herb Steam|c|steam|quiet|Puffs of fragrant steam rise from a little herb pot.
Berry-Dye Day|h|dye|line|Cloth swatches come out of a dye tub in different berry colors.
Shell Sort|t|shells|market|A group of shells travels into trays by size.
Woven Nest|n|nest|quiet|Bent reeds weave together into a low nest.
Reed Whistle|r|pipes|stage|Reeds sway in order as an echo ripples across the stand.
Stump-Ring Count|e|rings|lesson|The rings of a cut log light up from the center out.
Root-Vegetable Twins|f|roots|market|A pair of comically forked roots pops up beside the baskets.
Clover Cloth|h|sprout|line|A small clover patch opens under a drying blanket.
The Gourd Roller|t|gourds|parade|Striped gourds roll side to side on a tiny course.
Pine-Resin Beads|c|beads|work|Amber beads slide along two bent wooden loops.
Twig Bridge Trial|i|bridge|lesson|A little log cart rolls across a lashed twig span.
`,
medieval:`
The Bell Founder|i|bell|work|A cast bronze bell swings from a timber frame.
Miller’s Wind Trial|f|windmill|lesson|A hand-built windmill starts turning above sacks of grain.
Lantern Procession|r|lanterns|parade|Warm candle lanterns swing under scalloped cloth.
Guild Banner Day|t|flags|market|A set of striped guild pennants unfurl above trade samples.
Herbalist’s Tray|c|herbs|lesson|Bright bunches of herbs open on a healer’s drying rack.
Story Scroll|e|scroll|quiet|Painted parchment unrolls into a row of illustrations.
The Long Loom|h|loom|line|A shuttle crosses taut threads to weave a checked cloth.
Mini Drawbridge|i|bridge|work|A hinged wooden bridge lifts and lowers.
Town Crier’s Stand|t|scroll|stage|A notice unrolls as the crier greets the market.
Bakery’s Braided Loaf|h|bread|market|A braided loaf rotates beside a board of flour and rolls.
The Sundial Lesson|e|sundial|lesson|A model sundial’s shadow sweeps along marked hour stones.
Cloister Seedlings|n|sprout|quiet|Seedlings open in clay pots around a little stone crosswalk.
Pageant Crowns|r|crowns|stage|Costume crowns make a synchronized bow on a timber stage.
Clay Cup Kiln|i|cups|work|Clay cups rotate on a wheel beside a potter’s supplies.
Waterwheel Test|f|wheel|lesson|Water drops pass through the paddles of a working model.
Owlcrest Wax Seals|e|seals|work|A carved stamp presses three wax seals onto parchment.
The Juggling Jester|r|juggle|stage|Three juggling props trace a quick figure eight.
Apple Crate Weigh-In|t|scale|market|A balance beam moves as apples and weights settle.
Fernbank Bee Skep|n|bees|lesson|Bees loop around a woven little hive.
The Apothecary’s Mortar|c|mortar|work|A pestle crushes herbs while a healer demonstrates.
`,
industrial:`
Steam Whistle Display|i|steam|work|A brass demonstration whistle sends up puffs in a pattern.
Pocket Rail Trial|t|train|lesson|A tiny railcar shuttles along three laid tracks.
Lever Lift Challenge|i|crane|work|A boom lifts a crate with a visible counterweight.
Glow Filament Lesson|e|bulbs|lesson|Three glass bulbs switch on along a simple demonstration circuit.
Factory Clock Reset|h|clock|line|The hands of a tall factory clock turn until they line up.
Paper Feed Test|e|printing|work|A hand press feeds and stamps two fresh sheets.
Piston Pump Display|f|pump|lesson|An exposed piston lifts water into an irrigation pipe.
Tunnel Ventilator|i|turbine|work|Broad fan blades draw a ribbon toward a vent and let it go.
Tin Toy March|r|tinbots|parade|Three tin toys bob forward under a striped festival canopy.
The Telegram Table|t|signals|market|A signal jumps between posts beside a row of parcels.
Parcel Conveyor|t|conveyor|work|A tread carries crates past padded sorting rollers.
Rolling Barrel Run|t|barrels|parade|Three wooden barrels roll through separate tracks.
Workshop Blueprint|e|quill|work|A pointer draws a curve across a workshop plan.
The Glasshouse Mist|n|mist|quiet|Fine spray sweeps across a short row of demonstration plants.
Pressed Flower Album|n|book|quiet|A book opens to reveal five colorful pressed flowers.
Laundry Line Pulley|h|loom|line|The cloth and its pulley slide between two little posts.
Calibration Day|c|scale|lesson|Standard weights balance a clinic’s tabletop scale.
Steam Kettle Circle|c|cups|picnic|A kettle puffs while the cups gather round.
Mechanical Music Box|r|drums|stage|A pinned drum rotates with a series of colored beat markers.
Bandstand Reel|r|wheel|stage|Painted wheel spokes turn as performers mark time.
`,
modern:`
Solar Oven Picnic|h|solar|picnic|A shiny folding solar oven turns toward the light beside picnic mugs.
Bicycle Safety Loop|r|cycle|parade|A small bicycle rolls around a course of striped cones.
Community Weather Lab|e|weather|lesson|Anemometer cups turn while a windsock pivots beneath them.
Rooftop Seed Trial|f|sprout|work|Seedlings open in green modular trays beside covered buckets.
Quiet Electric Delivery|t|electric|market|A boxy little electric van stops, its lights blink, and the parcel shelf swings out.
Recycling Sort Sprint|n|sorting|work|Color-coded objects send themselves into different recycling bins.
Pop-Up Splash Pad|r|fountain|play|Six little jets wave across a patterned splash pad.
Solar Panel Handoff|i|solar|work|Two hinged solar panels track their angle on a repair stand.
The Little Traffic Lab|e|traffic|lesson|A model crossing cycles through its traffic lights.
Rescue Route Drill|c|electric|lesson|A small striped clinic van shows how to leave a clear route.
Neon Sign Workshop|i|sign|work|Segmented tubes switch on to build a smiling sign.
Therapy Garden Bubbles|c|bubbles|quiet|Slow bubbles drift along a peaceful garden seat.
Street Art Shapes|r|palette|stage|A new mural assembles, one bold shape at a time.
Food Hall Tasting|t|bread|market|A tasting table shows different rolls turning on a lazy susan.
Magnet Maze|e|tiles|lesson|A guided piece moves through a colorful tile path.
Wind Energy Day|n|turbine|lesson|A small turbine spins as its direction indicator turns.
Balcony Clothes Lab|h|ribbon|line|Bright fabric shows how air bends over a balcony rail.
Rain Gauge Swap|f|water|lesson|Colored floats rise and fall in clear measuring tubes.
Postcard Scanner|t|signals|market|A beam scans rows of patterned cards at a dispatch table.
Community Time Capsule|h|capsule|quiet|A time capsule opens to show a neatly rolled memory.
`,
space:`
Rover Graduation|i|rover|work|A cheerful six-wheel rover follows an S-bend and lifts a tiny scanner.
Pocket Orbit Demo|e|orbit|lesson|Three little moons circle a model planet on different tracks.
Dust Shield Test|i|shields|work|Two curved shields open in time with a swirl of dust.
Aurora Sweep|n|aurora|quiet|Colored ribbons fold and unfold above a little sensor station.
Cargo Pod Catch|t|capsule|work|A rounded cargo pod slides onto a pair of guide rails.
Hover Ferry Test|t|hover|market|A blue passenger pod glides just above the ground.
Moon Garden Sprouts|f|dome|lesson|Glass covers lift above tiny plants opening in moon soil.
Starlight Walk|r|constellation|parade|A scattering of star shapes joins into a recognizable figure.
Roll-and-Rest Chair|c|hover|quiet|A cushion-shaped mobility chair floats through a gentle turn.
Comet Post|t|comet|market|A streak passes over a postal stand that opens a small mail pod.
Satellite Tuning|e|dish|work|A little dish turns outward before its signal rings appear.
Laser Pinball|r|juggle|play|Bright balls trace bouncing paths over a tiny play table.
Tiny Crater Lab|e|crater|lesson|Small spheres fall into sand and reveal different crater rings.
Docking Practice|i|capsule|lesson|Two model pods line up; their docking collars close.
Moonshoe Hop|r|boots|play|Big soft boots demonstrate slow, springy jumps.
Airlock Garden|h|dome|quiet|A household dome opens around a table of flowers.
Gravity Kitchen|h|orbit|picnic|Lunch orbits a countertop model instead of landing on the plate.
Water in Low Gravity|c|droplets|lesson|Large rounded droplets join, then separate again.
Sky-Sail Calibration|n|sail|lesson|A folded shiny sail opens from a sensor mast.
Ice Sample Parade|f|crystals|parade|Blue crystals turn slowly above insulated sample trays.
`};

const slug=name=>name.toLowerCase().replaceAll('’','').replace(/[^a-z0-9]+/g,'-');
export const showEras=Object.freeze(['forest','medieval','industrial','modern','space']);
export const showPools=Object.freeze(Object.fromEntries(Object.entries(rows).map(([era,list])=>[era,Object.freeze(
  list.trim().split('\n').map((row,index)=>{
    const [name,district,prop,scene,description]=row.split('|');
    return Object.freeze({id:slug(name),name,era,sector:districts[district],prop,scene,description,index});
  }))])));
export const townShows=Object.freeze(Object.fromEntries(Object.values(showPools).flat().map(spec=>[spec.id,spec])));
