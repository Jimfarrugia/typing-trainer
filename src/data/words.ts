// Common English words for the text track. Lowercase letters only; capitals and punctuation are added by the generator.
// A few uncommon short words (lass, jag, flask...) are here so the home-row levels have real words to type.
export const ENGLISH = `
a as ask add all ad ads dad sad lad fad had has hall half glad flag flags flash dash gas lash shall flask salad
gash hash lag sag jag ash ashes fall falls alas lass gall shag slag sash dagger glass dull
the be to of and in that have it for not on with he as you do at this but his by from they we say her
she or an will my one all would there their what so up out if about who get which go me when make can
like time no just him know take people into year your good some could them see other than then now look
only come its over think also back after use two how our work first well way even new want because any
these give day most us is was are were been has had did said made went told found gave took came knew
thought saw felt left kept held brought began seemed turned asked called tried used moved lived
man men woman women child children world life hand part place case week company system program question
government number night point home water room mother area money story fact month lot right study book eye
job word business issue side kind head house service friend father power hour game line end member law
car city community name president team minute idea kid body information school face others level office
door health person art war history party result change morning reason research girl guy moment air
teacher force education foot feet boy age policy everything process music market sense nation plan
college interest death experience effect class control care field development role effort rate heart
drug show leader light voice wife police mind price report decision son view relationship town road
arm difference value building action model season society tax director position player record paper
space ground form event official matter center couple site project activity star table need court oil
situation cost industry figure street image phone data picture practice piece land product doctor wall
patient worker news test movie north love support technology step baby computer type attention film
tree source organization hair window evidence population truth song sea river garden glass dog cat
bird fish horse sun moon sky rain snow wind fire stone hill lake farm field road bridge island ship
boat train plane bus bike shop store bank hotel church library kitchen bed chair desk floor roof wall
shirt shoe hat coat bag box cup plate bowl knife fork spoon bread milk tea coffee egg rice meat fruit
apple orange lemon salt sugar butter cheese cake soup dinner lunch breakfast meal food drink juice
red blue green yellow black white brown gray pink gold silver dark light bright
good new first last long great little own other old right big high different small large next early
young important few public bad same able best better sure free low late hard real full special easy
clear recent certain whole strong possible true federal international simple short single fine local
happy ready huge serious wrong left general similar dead nice main hot cold warm cool wet dry soft
quick quiet loud fast slow rich poor safe deep wide flat sharp thick thin heavy fresh clean busy
strange simple lucky proud brave calm kind wild fair glad sad sick tired angry funny pretty ugly
be have do say go get make know think take see come want look use find give tell work call try ask
need feel become leave put mean keep let begin seem help talk turn start show hear play run move like
live believe hold bring happen write provide sit stand lose pay meet include continue set learn lead
understand watch follow stop create speak read allow add spend grow open walk win offer remember
consider appear buy wait serve die send expect build stay fall cut reach kill remain suggest raise pass
sell require report decide pull break push drive fly swim sing dance draw paint cook clean wash fix
carry catch climb close cover cross drop fill finish hide hit hope join jump kick kiss laugh lie lift
listen mark miss name order pick plant point pour press reach rest ride ring roll rush save shake share
shout sleep smile smell sound spell spill stick store study taste teach thank throw touch travel trust
visit wake wear wish wonder worry yell agree argue arrive avoid borrow choose collect count enjoy explain
fail guess imagine invite marry notice prefer prepare promise protect refuse repeat reply return
search shut sign solve suppose
very often always never sometimes usually again still already almost also ever even here there where
today tonight tomorrow yesterday soon later away down off out over under above below inside outside
near far before after during while since until through across along around behind between beyond
into onto upon toward without within against among
i me my mine you your yours he him his she her hers it its we us our ours they them their theirs
this that these those who whom whose what which why how each every both either neither some any many
much more most less least few several enough such
and but or nor so yet for if then than because although unless whether though once
one two three four five six seven eight nine ten eleven twelve twenty thirty hundred thousand million
first second third half dozen
yes no not okay please thanks sorry hello goodbye
sky jar far fur fun sun run rug hug jug mug bug dug rush hush lush gush slush flush blush brush
us usual sugar hard lard dark lark sharp harsh shark
fears dear deal real heal seal sale ale lake fake sake rake hike like dike file isle aisle ride side
idea ideas ear year rear gear hear fear sear red rid kid lid hid did skid slid fig dig rig jig
zero zone size prize lazy crazy freeze amazing realize zoo quiz puzzle jazz buzz maze haze blaze gaze doze froze
frozen dozen dozens citizen magazine horizon zip zebra breeze sneeze squeeze seize zest organize
quite quick quiet queen quest quote equal square liquid request unique quarter quality
joy joke judge juice jump just job join jacket jeans journey major object project subject enjoy
box fox mix six next text wax tax exit extra exam example relax taxi expert fix sixty excuse explore
sure user use ruse fuse fused fire hire dire liar air hair fair lair rare share flare glare
`
  .trim()
  .split(/\s+/)
  .filter((w, i, all) => all.indexOf(w) === i)
