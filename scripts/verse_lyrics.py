"""One token per sung onset. Underscores extend the previous syllable."""

BELLS = "Jin- gle bells, jin- gle bells, jin- gle all the way! Oh what joy it is to ride in a one horse o- pen sleigh!"
WISH = ("We wish you a mer- ry Christ- mas, we wish you a mer- ry Christ- mas, "
        "we wish you a mer- ry Christ- mas and a hap- py New Year!")
FA = "fa la la la la, la la la la!"
GLORIA = "Glo- " + "_ " * 30 + "ri- a, ho- san- na in ex- cel- sis!"
ADORE = "O come, let us a- dore Him,"
VENITE = "ve- ni- te a- do- re- mus,"
POJDME = "Pojď- me se mu kla- ně- ti,"

VERSES = {
    "silent-night": {
        "cs": (
            "Ti- _ chá noc, sva- _ tá noc, ja- ký jas vů- kol nás!",
            "Dří- má svět, pár jen ro- di- čů bdí,",
            "dě- ťát- ko v~jes- lích ti- še _ spí.",
            "Spi, ne- bes- ký Pa- ne náš, spi, ne- bes- ký Pa- ne náš.",
        ),
        "en": (
            "Si- _ lent night, ho- _ ly night, all is calm, all is bright.",
            "Round yon vir- _ gin moth- er and Child,",
            "ho- ly In- fant so ten- der and mild.",
            "Sleep in heav- _ en- ly peace, sleep _ in heav- en- ly peace.",
        ),
        "de": (
            "Stil- _ le Nacht, hei- li- ge Nacht, al- les schläft, ein- sam wacht.",
            "Nur das trau- te hoch- hei- li- ge Paar,",
            "hol- der Kna- be im lock- i- gen Haar.",
            "Schlaf in himm- _ li- scher Ruh, schlaf _ in himm- li- scher Ruh.",
        ),
    },
    "jingle-bells": {
        "en": (BELLS, BELLS),
        "cs": (
            "Rol- nič- ky, rol- nič- ky, co to zvo- ní v~nich? Zvo- ní zvo- ny, zvo- ní mráz a z~ne- be pa- dá _ sníh.",
            "Rol- nič- ky, rol- nič- ky, co to zvo- ní v~nich? Zvo- ní zvo- ny, zvo- ní mráz a z~ne- be pa- dá _ sníh.",
        ),
    },
    "deck-the-halls": {"en": (
        "Deck the halls with boughs of hol- ly,", FA,
        "’Tis the sea- son to be jol- ly,", FA,
        "Don we now our gay ap- par- el,", FA,
        "Troll the an- cient Yule- tide car- ol,", FA,
    )},
    "we-wish-you": {"en": (
        WISH, "Good ti- dings we bring to you and your kin,",
        "good ti- dings _ for _ Christ- mas and a hap- py New Year!", WISH,
    )},
    "adeste-fideles": {
        "en": (
            "O come, all ye faith- ful, joy- ful and tri- um- phant,",
            "O come ye, O _ come ye to Beth- le- _ hem.",
            "Come and be- hold Him, born the King of an- _ gels.",
            ADORE, ADORE, ADORE, "Christ _ the _ Lord.",
        ),
        "la": (
            "A- des- te fi- de- les, lae- ti tri- um- phan- tes,",
            "ve- ni- te, ve- _ ni- te in Beth- le- _ hem.",
            "Na- tum vi- de- te Re- gem an- ge- lo- _ rum.",
            VENITE, VENITE, VENITE, "Do- _ mi- _ num.",
        ),
        "cs": (
            "Pojď- me všich- ni spo- lu, ra- dost- ně a slav- ně,",
            "pojď- me se spo- _ lu dnes do Bet- lé- _ ma.",
            "V~jes- lích tam le- ží Král všech an- dě- lů _ náš.",
            POJDME, POJDME, POJDME, "Krá- _ li _ všech.",
        ),
    },
    "joy-to-the-world": {"en": (
        "Joy to the world, the Lord is come! Let earth re- ceive her King!",
        "Let ev- ’ry heart pre- pare Him room, let ev- ’ry heart pre- pare Him room,",
        "and heav’n and na- ture _ sing, _ _ and heav’n and na- ture _ sing, _ _",
        "and heav’n, and heav’n, _ and na- ture sing!",
    )},
    "hark-the-herald": {"en": (
        "Hark! The her- ald an- gels _ sing, glo- ry to the new- born King!",
        "Peace on earth and mer- cy _ mild, God and sin- ners re- con- ciled.",
        "Joy- ful, all ye na- tions _ rise, join the tri- umph of the _ skies.",
        "With th’an- gel- ic host pro- claim, Christ is _ born in Beth- le- hem!",
        "Hark! The her- ald an- gels sing, glo- ry _ to the new- born King!",
    )},
    "the-first-noel": {"en": (
        "The _ first _ No- _ el the _ an- _ gel said, was to cer- _ tain",
        "poor shep- herds in fields they lay.",
        "In _ fields _ where _ they lay _ keep- _ ing sheep, on a cold _ win-",
        "ter’s night _ that was so deep.",
        "No- _ el, _ No- _ el, No- _ el, No- el,",
        "born is the King of _ Is- ra- _ el!",
    )},
    "away-in-a-manger": {"en": (
        "A- way in a _ man- ger, no _ crib for a bed,",
        "the _ lit- tle Lord Je- sus laid _ down His sweet head.",
        "The stars in the _ bright sky looked _ down where He lay,",
        "the _ lit- tle Lord Je- sus a- _ sleep on the hay.",
    )},
    "what-child-is-this": {"en": (
        "What Child is this, _ who laid to rest, _ on Ma- ry’s lap _ is sleep- ing?",
        "Whom an- gels greet _ with an- thems sweet, _ while shep- _ herds watch _ are keep- ing?",
        "This, this _ is Christ the King, _ whom shep- herds guard _ and an- gels sing.",
        "Haste, haste _ to bring Him laud, _ the Babe, _ the Son _ of Ma- ry!",
    )},
    "god-rest-ye": {"en": (
        "God rest ye mer- ry, gen- tle- men, let noth- ing you dis- may.",
        "Re- mem- ber Christ our Sa- viour was born on Christ- mas _ Day,",
        "to save us all from Sa- tan’s pow’r when we were gone a- stray.",
        "O _ ti- dings of com- fort and _ joy, com- _ fort and joy,",
        "O _ ti- dings of com- fort and _ joy!",
    )},
    "o-christmas-tree": {
        "en": (
            "O Christ- mas tree, O Christ- mas tree, thy leaves are so un- chang- ing.",
            "Not on- ly green when sum- mer’s here, but al- so when ’tis cold and drear.",
            "O Christ- mas tree, O Christ- mas tree, thy leaves are so un- chang- ing.",
        ),
        "de": (
            "O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter!",
            "Du grünst nicht nur zur Som- mer- zeit, nein, auch im Win- ter, wenn es schneit.",
            "O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter!",
        ),
        "cs": (
            "Ó jed- lič- ko, ó jed- lič- ko, jak stá- le ze- le- ná jsi!",
            "Ty ze- le- ná jsi ce- lý rok, i když nám zmrz- ne ti- chý tok.",
            "Ó jed- lič- ko, ó jed- lič- ko, jak stá- le ze- le- ná jsi!",
        ),
    },
    "holly-and-ivy": {"en": (
        "The hol- ly and the i- vy, when they are both full grown,",
        "of all _ the trees that are in the wood, _ the hol- ly bears the crown.",
        "The ris- ing of the _ sun, and the run- ning of the deer,",
        "the _ play- ing of the mer- ry or- gan, sweet sing- ing in the choir.",
    )},
    "ding-dong-merrily": {"en": (
        "Ding dong! Mer- ri- ly on high, in heav’n the bells are ring- ing.",
        "Ding dong! Ver- i- ly the sky is riv’n with an- gel sing- ing.", GLORIA, GLORIA,
    )},
    "nesem-vam-noviny": {"cs": (
        "Ne- sem _ vám _ no- vi- _ ny, _ po- slou- _ chej- _ te,",
        "z~bet- lém- _ ské _ kra- ji- _ ny, _ po- zor _ dej- _ te.",
        "Slyš- te je pil- ně a ne- o- myl- ně, slyš- te je pil- ně a ne- o- myl- ně,",
        "roz- jí- _ mej- _ te!",
    )},
}
VERSES["ticha-noc"] = VERSES["silent-night"]
