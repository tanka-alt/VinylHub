/* ==========================================================================
   Keelevalik: eesti (lähtekeel) ja inglise.

   Lehe tekstid on HTML-is ja skriptides eesti keeles. Inglise keele puhul
   asendatakse need sõnastiku järgi otse lehel: algul kogu leht, edaspidi
   MutationObserver tõlgib ka kõik, mida skriptid hiljem lisavad (kaardid,
   teated, ostukorv). Tagasi eesti keelele lülitudes taastatakse algtekst.

   Sõnastiku võti on eestikeelne tekst ise (nagu gettextis), nii et HTML-i
   ei pea iga sildi juurde võtmeid lisama. Liitlaused (nt "Näita rohkem
   tulemusi (+5)") tõlgitakse mustrite järgi.

   Laaditakse <head>-is, et lehe tekstid oleksid tõlgitud enne esimest
   kuvamist ja VH.t oleks olemas, kui app.js käivitub.
   ========================================================================== */
(function () {
  var VH = window.VH = window.VH || {};
  var VOTI = 'vinylhub-keel';

  /* --- sõnastik: eesti → inglise --- */
  var EN = {
    /* päis ja üldine */
    'VinylHub — Igal vinüülil on oma lugu': 'VinylHub — Every record spins a story',
    'Vinüülid': 'Vinyl',
    'Otsi vinüüle': 'Search records',
    'Otsi muusikat': 'Search music',
    'Otsi': 'Search',
    'VinylHub avaleht': 'VinylHub home',
    'Konto ja ostukorv': 'Account and cart',
    'Keel': 'Language',
    'Minu konto': 'My account',
    'Ostukorv': 'Cart',
    'Asukoht': 'Breadcrumb',
    'Avaleht': 'Home',
    'Kollektsioon': 'Collection',
    'Proovi uuesti': 'Try again',

    /* avaleht */
    /* sõnamäng: "spin a story" = lugu jutustama + plaadi pöörlemine (nagu "lugu" = jutt ja laul) */
    'Igal vinüülil on': 'Every record',
    'oma lugu.': 'spins a story.',
    'Igaks hetkeks.': 'For every moment.',
    'Sirvi kollektsiooni': 'Browse the collection',
    'Populaarsed': 'Popular',
    'Sirvi kõiki': 'Browse all',
    'Lisa žanr': 'Add genre',
    'Nädala album': 'Album of the week',
    'Sissejuhatav lõik: kes artist on ja miks just see album nädala valikusse sattus. Kaks kuni kolm lauset.':
      'An opening paragraph: who the artist is and why this album was picked for the week. Two or three sentences.',
    'Teine lõik kirjeldab kõlapilti — instrumente, meeleolu, tempot. Siia sobib ka võrdlus mõne tuntuma plaadiga.':
      'The second paragraph describes the sound — instruments, mood, tempo. A comparison with a better-known record fits here too.',
    'Kolmas lõik räägib albumi loost või teemast ning lõpetab mõttega, kellele see plaat kõige rohkem korda läheb.':
      'The third paragraph tells the story or theme of the album and ends with who this record will speak to most.',
    'Loe rohkem': 'Read more',
    'Uued tulijad': 'New arrivals',
    'Liitu Vinüüliklubiga!': 'Join the Vinyl Club!',
    'E-post': 'Email',
    'Ole esimene, kes avastab uued tooted, piiratud tiraažid ja eksklusiivsed ainult liikmetele mõeldud pakkumised.':
      'Be the first to discover new releases, limited editions and exclusive members-only offers.',
    'Liitu': 'Join',
    'Albumi tooriku eelvaade': 'Album placeholder preview',
    'Albumi toorik': 'Album placeholder',

    /* soovitused ja kaardid */
    'Soovitused': 'Recommended',
    'Soovitus': 'Recommendation',
    'Lühike soovituse tekst — kolm kuni neli rida sellest, miks just see plaat esile tõsteti.':
      'A short recommendation — three or four lines on why this record was picked.',
    'Loe edasi': 'Read on',
    'Lisa ostukorvi': 'Add to cart',
    'Lisatud ostukorvi': 'Added to cart',
    'Tasuta': 'Free',
    'Esile tõstetud': 'Highlighted',
    'Kõik soovitused': 'All recommendations',

    /* filtrid */
    'Filtrid': 'Filters',
    'Hind': 'Price',
    'Eritooted': 'Special items',
    'Ettetellimisel': 'Pre-order',
    'Klubi liikmetele': 'Club members',
    'Sooduspakkumised': 'On sale',
    'Järjesta': 'Sort',
    'Uuemast vanemani': 'Newest first',
    'Vanemast uuemani': 'Oldest first',
    'A – Y': 'A – Z',
    'Y – A': 'Z – A',
    'Odavamast kallimani': 'Price: low to high',
    'Kallimast odavamani': 'Price: high to low',
    'vaikimisi (uuemast vanemani)': 'default (newest first)',
    'Kategooriad': 'Categories',
    'Väikseim hind, täpne väärtus': 'Minimum price, exact value',
    'Väikseim hind': 'Minimum price',
    'Suurim hind': 'Maximum price',
    'Suurim hind, täpne väärtus': 'Maximum price, exact value',
    'Näita vähem': 'Show less',
    'vinüül': 'record',
    'vinüüli': 'records',
    'Otsing:': 'Search:',
    'Kategooriad:': 'Categories:',
    'Eritooted:': 'Special items:',
    'Hind:': 'Price:',
    'Järjestus:': 'Sort:',

    /* tulemuste lehed */
    'Otsingu tulemused': 'Search results',
    'Selle valikuga vinüüle ei leidnud. Proovi filtreid laiendada.':
      'No records match this selection. Try widening the filters.',
    'Vinüüliarhiiv': 'Vinyl archive',
    'Vinüüliklubi': 'Vinyl Club',
    'Vinüüliklubi pakkumised': 'Vinyl Club offers',
    'Vinüüliklubi liikmetele': 'For Vinyl Club members',
    'Laen vinüüle… andmebaas ärkab, see võib võtta mõne sekundi.':
      'Loading records… the database is waking up, this may take a few seconds.',
    'Näitan viimati salvestatud kataloogi — andmebaas ei vasta hetkel.':
      'Showing the last saved catalogue — the database is not responding right now.',
    'Vinüülide laadimine ebaõnnestus.': 'Failed to load records.',

    /* albumi leht */
    'Klõpsa suurendamiseks': 'Click to enlarge',
    'Vinüül · LP': 'Vinyl · LP',
    'Vinüül · LP · Ettetellimisel': 'Vinyl · LP · Pre-order',
    'Klubiliikmele': 'Club price',
    'Ilmumisaasta': 'Release year',
    'Formaat': 'Format',
    'Plaadifirma': 'Label',
    'Laoseis': 'In stock',
    'Albumist': 'About the album',
    'Siia tuleb albumi kirjeldus. Paar lõiku loo taustast, salvestusest ja sellest, miks see plaat riiulile kuulub.':
      'The album description goes here. A couple of paragraphs on its background, the recording and why this record belongs on the shelf.',
    'Teine lõik võib rääkida kõlapildist ja sellest, kellele album kõige rohkem korda läheb.':
      'The second paragraph can talk about the sound and who the album will speak to most.',
    'Lugude nimekiri': 'Tracklist',
    'Sarnased vinüülid': 'Similar records',
    'Suurenda albumi kaant': 'Enlarge album cover',
    'Albumi esikaane toorik': 'Album cover placeholder',
    'Albumi kaas koos vinüüliga': 'Album cover with the record',
    'Vähenda kogust': 'Decrease quantity',
    'Suurenda kogust': 'Increase quantity',
    'Sulge suurendus': 'Close enlarged view',
    'Albumi esikaas suurendatult': 'Album cover, enlarged',
    'Albumi kaas koos vinüüliga, suurendatult': 'Album cover with the record, enlarged',

    /* konto */
    'Kasutaja': 'User',
    'VHK liige': 'Club member',
    'Profiil': 'Profile',
    'Nimi, e-post, telefon ja aadressid.': 'Name, email, phone and addresses.',
    'Isikuandmed': 'Personal details',
    'Kontakttelefon': 'Phone',
    'Tarneaadressid': 'Delivery addresses',
    'Tellimused': 'Orders',
    'Minu tellimused ja nende jälgimine.': 'My orders and tracking.',
    'Minu tellimused': 'My orders',
    'Tellimuse jälgimine': 'Order tracking',
    'Tagastused': 'Returns',
    'Makseinfo': 'Payment info',
    'Salvestatud kaardid, maksetingimused ja juhised.': 'Saved cards, payment terms and instructions.',
    'Logi välja': 'Log out',
    'Lõpeta sessioon.': 'End the session.',
    'Logi sisse': 'Log in',
    'Konto andmed': 'Account details',
    'E-post *': 'Email *',
    'Parool *': 'Password *',
    'sinu@email.ee': 'you@email.com',
    'Vähemalt 6 märki': 'At least 6 characters',
    'Unustasid parooli?': 'Forgot your password?',
    'Loo uus konto': 'Create an account',
    'Uus parool': 'New password',
    'Vali uus parool': 'Choose a new password',
    'Uus parool *': 'New password *',
    'Korda uut parooli *': 'Repeat new password *',
    'Salvesta uus parool': 'Save new password',
    'Vale e-post või parool.': 'Wrong email or password.',
    'Kinnita enne e-posti aadress, et sisse logida.': 'Please confirm your email address before logging in.',
    'Selle e-postiga konto on juba olemas.': 'An account with this email already exists.',
    'Parool peab olema vähemalt 6 märki.': 'The password must be at least 6 characters.',
    'Taastamisleht avati otse, mitte e-kirja lingi kaudu. Küsi uus taastamislink.':
      'The reset page was opened directly, not through the email link. Request a new reset link.',
    'E-kirja link on aegunud või juba kasutatud. Küsi uus link ja ava see kohe.':
      'The email link has expired or has already been used. Request a new link and open it right away.',
    'Sisesta e-post ja parool.': 'Enter your email and password.',
    'Login sisse…': 'Logging in…',
    'Loon kontot…': 'Creating account…',
    'Konto loodud. Kinnita oma e-posti aadress, et sisse logida.':
      'Account created. Confirm your email address to log in.',
    'Sisesta enne e-posti aadress, kuhu taastamislink saata.':
      'Enter the email address to send the reset link to first.',
    'Saadan taastamislinki…': 'Sending reset link…',
    'Kontrolli oma e-posti — saatsime lingi parooli taastamiseks.':
      'Check your email — we sent you a link to reset your password.',
    'Paroolid ei kattu.': 'The passwords do not match.',
    'Parool vahetatud! Suunan konto juurde…': 'Password changed! Taking you to your account…',

    /* ostukorv ja kassa */
    'Makseandmed': 'Payment',
    'Tarneviis': 'Shipping',
    'Kinnitus': 'Confirmation',
    'Tellimuse sammud': 'Checkout steps',
    'Ostukorv on tühi.': 'Your cart is empty.',
    'Sirvi vinüüle': 'Browse records',
    'Eemalda ostukorvist': 'Remove from cart',
    'Kokkuvõte': 'Summary',
    'Tooteid': 'Items',
    'Vahesumma': 'Subtotal',
    'Tarne': 'Delivery',
    'Kokku': 'Total',
    'Edasi makseandmete juurde': 'Continue to payment',
    'Tarne tasuta alates 50 €.': 'Free delivery from 50 €.',
    'Jätka sirvimist': 'Continue browsing',
    'Vali makseviis': 'Choose a payment method',
    'Pangalink': 'Bank link',
    'Swedbank, SEB, LHV, Coop. Suunatakse panka.': 'Swedbank, SEB, LHV, Coop. You will be redirected to your bank.',
    'Krediitkaart': 'Credit card',
    'Visa, Mastercard. Kaardi saab kontole salvestada.': 'Visa, Mastercard. The card can be saved to your account.',
    'Kaardi andmed': 'Card details',
    'Kaardi number': 'Card number',
    'Kehtiv kuni': 'Expiry date',
    'KK / AA': 'MM / YY',
    'Turvakood': 'Security code',
    'Kaardiomaniku nimi': 'Cardholder name',
    'Nimi kaardil': 'Name on card',
    'Maksetingimused': 'Payment terms',
    'Makse teostatakse turvalises pangakeskkonnas. Tellimus vormistatakse pärast makse kinnitust ja saadetakse tavaliselt ühe tööpäeva jooksul.':
      'Payment is made in a secure banking environment. The order is processed once the payment is confirmed and usually ships within one business day.',
    'Juhised: vali pank, kinnita makse ning sind suunatakse automaatselt tagasi VinylHubi kinnituslehele.':
      'Instructions: choose your bank, confirm the payment and you will be taken back to the VinylHub confirmation page automatically.',
    'Edasi tarneviisi juurde': 'Continue to shipping',
    'Tagasi ostukorvi': 'Back to cart',
    'Kuhu saadame?': 'Where should we send it?',
    'Pakiautomaat': 'Parcel locker',
    '1–2 tööpäeva. Tasuta alates 50 €.': '1–2 business days. Free from 50 €.',
    'Kuller': 'Courier',
    'Kohaletoimetamine aadressile 1–3 tööpäeva jooksul.': 'Delivered to your address within 1–3 business days.',
    'Vali pakiautomaat': 'Choose a parcel locker',
    'Linn': 'City',
    'Automaat': 'Locker',
    'Vali automaat': 'Choose a locker',
    'Näidisautomaat 1': 'Sample locker 1',
    'Näidisautomaat 2': 'Sample locker 2',
    'Tarneaadress': 'Delivery address',
    'Aadress': 'Address',
    'Tänav, maja, korter': 'Street, house, apartment',
    'Postiindeks': 'Postal code',
    'Märkus kullerile': 'Note for the courier',
    'Vabatahtlik': 'Optional',
    'Edasi kinnitusele': 'Continue to confirmation',
    'Tagasi makseandmete juurde': 'Back to payment',
    'Kinnita tellimus': 'Confirm order',
    'Ülevaade': 'Overview',
    'Makseviis': 'Payment method',
    'Saaja': 'Recipient',
    'Enne kinnitamist': 'Before you confirm',
    'Kontrolli, et tarneviis ja makseandmed on õiged. Kinnitades nõustud müügitingimuste ja tagastusõigusega.':
      'Check that the delivery method and payment details are correct. By confirming, you accept the terms of sale and the right of return.',
    'Suundu maksma': 'Proceed to payment',
    'Prototüübis on see nupp meelega tegevuseta — päris makse siit edasi ei lähe.':
      'This is a prototype, so this button intentionally does nothing — no real payment is made.',
    'Tagasi tarneviisi juurde': 'Back to shipping',

    /* admin */
    'Admini vaated': 'Admin views',
    'Admin — vinüüli lisamine': 'Admin — add a record',
    'Vinüüli lisamine': 'Add a record',
    'Kogumikud': 'Collections',
    'Andmebaas': 'Database',
    'Kasutajad': 'Users',
    'Põhiandmed': 'Basic details',
    'Artisti nimi': 'Artist name',
    'Albumi pealkiri': 'Album title',
    'nt 2024': 'e.g. 2024',
    'Plaadifirma nimi': 'Label name',
    'Üle 10 aasta vanad lähevad automaatselt arhiivi.': 'Releases older than 10 years go to the archive automatically.',
    'Pildid': 'Images',
    'Lisa pilt': 'Add image',
    'Žanrid': 'Genres',
    'Hinnad': 'Prices',
    'Hind * (€)': 'Price * (€)',
    'Klubihind (€)': 'Club price (€)',
    'Soodushind (€)': 'Sale price (€)',
    'valikuline': 'optional',
    'Saadavus': 'Availability',
    'Kohe saadaval': 'Available now',
    'Plaat on laos ja läheb kohe teele.': 'The record is in stock and ships right away.',
    'Saabub hiljem; klient saab ette tellida.': 'Arrives later; customers can pre-order.',
    'Laoseis (tk)': 'Stock (pcs)',
    'nt 12': 'e.g. 12',
    'Kirjeldus': 'Description',
    'Albumi kirjeldus': 'Album description',
    'Albumi kirjeldus. Tühja rea abil saab teha uue lõigu.': 'Album description. Leave an empty line to start a new paragraph.',
    'Kirjeldus inglise keeles': 'Description in English',
    'Albumi kirjeldus inglise keeles (valikuline). Kui see on tühi, näidatakse ingliskeelsel lehel eestikeelset kirjeldust.':
      'Album description in English (optional). If empty, the English page shows the Estonian description.',
    'Esiletõstmine': 'Highlight',
    'Avalehe suur plokk. Korraga üks album.': 'The large block on the home page. One album at a time.',
    'E-poe ülemine soovituste plokk.': 'The recommendations block at the top of the shop.',
    'Lisainformatsioon': 'Additional information',
    'Lisainformatsioon inglise keeles': 'Additional information in English',
    'Miks see album esile tõsteti? See tekst kuvatakse esiletõstmise plokis.':
      'Why was this album highlighted? This text is shown in the highlight block.',
    'Sama tekst inglise keeles (valikuline).': 'The same text in English (optional).',
    'Lugude nimekiri (valikuline)': 'Tracklist (optional)',
    '+ Lisa lugu': '+ Add track',
    'Loo pealkiri': 'Track title',
    'Kestus': 'Duration',
    'Eemalda lugu': 'Remove track',
    'Salvesta ja vaata albumi lehte': 'Save and view the album page',
    'Automaatsed seosed': 'Automatic rules',
    'Avalehele ja filtrisse satuvad plaadid lisamise kuupäeva järgi — uusimad ees. Eraldi märkimist pole vaja.':
      'Records appear on the home page and in the filters by date added — newest first. No need to mark them separately.',
    'Järjestus tuleb sellest, kui mitu korda on plaat ostukorvi lisatud. Loendur kasvab poe kasutusest.':
      'The order comes from how many times a record has been added to a cart. The counter grows as the shop is used.',
    'Sinna langeb album automaatselt, kui ilmumisaasta on rohkem kui 10 aastat tagasi.':
      'An album lands there automatically when it was released more than 10 years ago.',
    'Tühjad väljad': 'Empty fields',
    'Mida siin täitmata jätad, seda albumi lehel ei kuvata — ka pealkirja ega rida ennast mitte.':
      'Whatever you leave empty here is not shown on the album page — not even its heading or row.',
    'Vaikimisi kaanepilt': 'Default cover',
    'Määra vaikimisi kaanepildiks': 'Set as default cover',
    'Kustuta pilt': 'Delete image',
    '✓ Esiletõstetud': '✓ Highlighted',
    'Artist, album ja hind on kohustuslikud.': 'Artist, album and price are required.',
    'Salvestan…': 'Saving…',
    'Salvestamine ebaõnnestus. Proovi uuesti.': 'Saving failed. Please try again.',
    'Muuda': 'Edit',
    'Kustuta': 'Delete',
    'Admin — kogumikud': 'Admin — collections',
    'Sektsioon': 'Section',
    'Pealkiri *': 'Title *',
    'Pealkiri inglise keeles': 'Title in English',
    'Silt': 'Tag',
    'Silt inglise keeles': 'Tag in English',
    'nt Uued, Populaarsed, Sooduspakkumised': 'e.g. New, Popular, On sale',
    'nt muusikažanr või sooduspakkumine': 'e.g. a genre or a sale',
    'Albumid': 'Albums',
    'Lisa andmebaasist': 'Add from database',
    'Otsi artisti või albumi järgi': 'Search by artist or album',
    'Salvesta kogumik': 'Save collection',
    'Loo uus sektsioon': 'Create a new section',
    'Olemasolevad kogumikud': 'Existing collections',
    'Kogumikke pole veel lisatud.': 'No collections yet.',
    'Liiguta vasakule': 'Move left',
    'Liiguta paremale': 'Move right',
    'Eemalda': 'Remove',
    'Pealkiri on kohustuslik.': 'A title is required.',
    'Lisa vähemalt üks album.': 'Add at least one album.',
    'Admin — andmebaas': 'Admin — database',
    'Andmebaas on tühi. Lisa esimene vinüül vahekaardilt': 'The database is empty. Add the first record on the tab',
    'Admin — kasutajad': 'Admin — users',
    'Laen kasutajaid…': 'Loading users…',
    'Kasutajate laadimine ebaõnnestus.': 'Failed to load users.',
    'Ühtegi kasutajat pole veel.': 'No users yet.',
    'Võta klubistaatus ära': 'Remove club status',
    'Tee klubiliikmeks': 'Make club member',
    'Võta õigused ära': 'Revoke admin',
    'Tee adminiks': 'Make admin',
    'Kas võtad kindlasti iseendalt admin-õigused ära?': 'Are you sure you want to remove your own admin rights?',
    'Iseenda kasutajat ei saa kustutada.': 'You cannot delete your own user.',

    /* jalus */
    'Meist': 'About us',
    'Meie lugu': 'Our story',
    'Kontakt': 'Contact',
    'Avasta': 'Discover',
    'Kliendiabi': 'Customer care',
    'Saatmine ja tagastamine': 'Shipping and returns',
    'Jälgi tellimust': 'Track your order',
    'KKK': 'FAQ',
    'Privaatsuspoliitika': 'Privacy policy',
    'VinylHub Spotifys': 'VinylHub on Spotify',
    'VinylHub Instagramis': 'VinylHub on Instagram',
    'VinylHub Facebookis': 'VinylHub on Facebook'
  };

  /* --- liitlaused: [muster, asendus]. Kasutaja sisu ($1) jääb puutumata. --- */
  var MUSTRID = [
    [/^Näita rohkem tulemusi \(\+(\d+)\)$/, 'Show more results (+$1)'],
    [/^Näita kõiki žanre \((\d+)\)$/, 'Show all genres ($1)'],
    [/^(\d+) tk$/, '$1 pcs'],
    [/^Lisatud: (.+)$/, 'Added: $1'],
    [/^Eemalda esiletõst: (.+)$/, function (m, x) { return 'Remove highlight: ' + tolgiOsa(x); }],
    [/^(.+) · Liige alates (\d{4})$/, '$1 · Member since $2'],
    [/^Liitus (.+)$/, 'Joined $1'],
    [/^Kasutaja · (.+)$/, 'User · $1'],
    [/^Pakiautomaat, (.+)$/, 'Parcel locker, $1'],
    [/^Muudad kirjet: (.+)\. Salvestamine kirjutab selle üle\.$/, 'Editing: $1. Saving will overwrite it.'],
    [/^Muudad sektsiooni: (.+)\. Salvestamine kirjutab selle üle\.$/, 'Editing section: $1. Saving will overwrite it.'],
    [/^Kogumik "(.+)" salvestatud\.$/, 'Collection "$1" saved.'],
    [/^Kustutada "(.+)"\?$/, 'Delete "$1"?'],
    [/^Kustuta sektsioon "(.+)"\?$/, 'Delete section "$1"?'],
    [/^Kustuta kasutaja (.+)\? Konto ise jääb Supabase Authis alles, aga profiil ja admin-õigused kaovad\.$/,
      'Delete user $1? The account itself stays in Supabase Auth, but the profile and admin rights are removed.'],
    [/^Ei õnnestunud: (.+)$/, 'Failed: $1'],
    [/^(Muutmine|Kustutamine) ebaõnnestus — puuduvad õigused\. Kontrolli, et (.+) on Supabase'is jooksutatud\.$/,
      function (m, mis, fail) {
        return (mis === 'Muutmine' ? 'Change' : 'Delete') + ' failed — missing permissions. Make sure ' + fail + ' has been run in Supabase.';
      }]
  ];

  /* Mitmest filtrinimest koosnev loend ("Ettetellimisel; Populaarsed") või
     järjestus ("vanemast uuemani, siis a – y") tõlgitakse osade kaupa. */
  var ERALDAJAD = [['; ', '; '], [', siis ', ', then ']];

  var vaikeTahtedeta = {};
  /* Tagurpidi sõnastik: skriptid kloonivad vahel juba tõlgitud elemente
     (nt kaardi ostukorvinupp), millel pole algteksti meeles — eesti keelde
     naastes taastatakse need ingliskeelse teksti järgi. Selleks on iga
     ingliskeelne tõlge sõnastikus ainulaadne. */
  var TAGASI = {};
  Object.keys(EN).forEach(function (k) {
    vaikeTahtedeta[k.toLowerCase()] = EN[k];
    if (!Object.prototype.hasOwnProperty.call(TAGASI, EN[k])) TAGASI[EN[k]] = k;
  });
  function tagasiEesti(tekst) {
    var puhas = tekst.replace(/\s+/g, ' ').trim();
    if (!puhas || !Object.prototype.hasOwnProperty.call(TAGASI, puhas)) return tekst;
    return tekst.match(/^\s*/)[0] + TAGASI[puhas] + tekst.match(/\s*$/)[0];
  }

  function tolgiOsa(tekst) {
    if (Object.prototype.hasOwnProperty.call(EN, tekst)) return EN[tekst];
    var v = vaikeTahtedeta[tekst.toLowerCase()];
    if (v != null) return /^[a-zõäöüšž]/.test(tekst) ? v.charAt(0).toLowerCase() + v.slice(1) : v;
    for (var i = 0; i < MUSTRID.length; i++) {
      if (MUSTRID[i][0].test(tekst)) return tekst.replace(MUSTRID[i][0], MUSTRID[i][1]);
    }
    for (var j = 0; j < ERALDAJAD.length; j++) {
      if (tekst.indexOf(ERALDAJAD[j][0]) > -1) {
        var osad = tekst.split(ERALDAJAD[j][0]);
        var tolgitud = osad.map(function (o) { var t = tolgiOsa(o); return t == null ? o : t; });
        if (tolgitud.join('|') !== osad.join('|')) return tolgitud.join(ERALDAJAD[j][1]);
      }
    }
    return null;
  }

  /* Tõlgib ühe teksti praegusesse keelde; tundmatu tekst jääb samaks.
     Tühikud teksti ümber säilivad (HTML-i reavahetused jms). */
  function t(tekst) {
    if (keel !== 'en' || !tekst) return tekst;
    var puhas = tekst.replace(/\s+/g, ' ').trim();
    if (!puhas) return tekst;
    var tulem = tolgiOsa(puhas);
    if (tulem == null) return tekst;
    return tekst.match(/^\s*/)[0] + tulem + tekst.match(/\s*$/)[0];
  }

  /* --- keele valik: salvestatud valik → brauseri keel → inglise --- */
  function algneKeel() {
    try {
      var k = localStorage.getItem(VOTI);
      if (k === 'et' || k === 'en') return k;
    } catch (e) {}
    var keeled = navigator.languages || [navigator.language || ''];
    return keeled.some(function (l) { return /^et\b/i.test(l); }) ? 'et' : 'en';
  }
  var keel = algneKeel();

  /* --- lehe tõlkimine --- */
  var ATRIBUUDID = ['placeholder', 'aria-label', 'title', 'alt'];
  var tekstid = new WeakMap();     /* tekstisõlm → { et, en } */
  var atribuudid = new WeakMap();  /* element → { nimi: { et, en } } */

  /* Vestlusrobot (kasutaja ja roboti sõnumid) ja data-i18n-skip märgisega
     alad jäetakse puutumata. Tekstikasti sisu on kasutaja kirjutatud tekst —
     seda ei tõlgita, küll aga kasti kohatäidet. */
  function jaetakseVahele(el) {
    return el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE' ||
      el.id === 'n8n-chat' || el.hasAttribute('data-i18n-skip') ||
      (el.classList && (el.classList.contains('chat-window-wrapper') || el.classList.contains('chat-layout')));
  }
  function onVahelejaetavasAlas(solm) {
    for (var el = solm.nodeType === 1 ? solm : solm.parentElement; el; el = el.parentElement) {
      if (jaetakseVahele(el)) return true;
    }
    return false;
  }

  function tolgiTekst(solm) {
    if (solm.parentNode && solm.parentNode.nodeName === 'TEXTAREA') return;
    var praegu = solm.nodeValue;
    var kirje = tekstid.get(solm);
    if (kirje && praegu === kirje.en) return;
    var en = t(praegu);
    if (en === praegu) { tekstid.delete(solm); return; }
    tekstid.set(solm, { et: praegu, en: en });
    solm.nodeValue = en;
  }
  function taastaTekst(solm) {
    if (solm.parentNode && solm.parentNode.nodeName === 'TEXTAREA') return;
    var kirje = tekstid.get(solm);
    if (kirje) {
      if (solm.nodeValue === kirje.en) solm.nodeValue = kirje.et;
      tekstid.delete(solm);
      return;
    }
    var et = tagasiEesti(solm.nodeValue);
    if (et !== solm.nodeValue) solm.nodeValue = et;
  }
  function tolgiAtribuut(el, nimi) {
    var praegu = el.getAttribute(nimi);
    if (praegu == null) return;
    var koik = atribuudid.get(el) || {};
    var kirje = koik[nimi];
    if (kirje && praegu === kirje.en) return;
    var en = t(praegu);
    if (en === praegu) { delete koik[nimi]; return; }
    koik[nimi] = { et: praegu, en: en };
    atribuudid.set(el, koik);
    el.setAttribute(nimi, en);
  }
  function taastaAtribuudid(el) {
    var koik = atribuudid.get(el) || {};
    for (var i = 0; i < ATRIBUUDID.length; i++) {
      var nimi = ATRIBUUDID[i], praegu = el.getAttribute(nimi);
      if (praegu == null) continue;
      if (koik[nimi]) { if (praegu === koik[nimi].en) el.setAttribute(nimi, koik[nimi].et); continue; }
      var et = tagasiEesti(praegu);
      if (et !== praegu) el.setAttribute(nimi, et);
    }
    atribuudid.delete(el);
  }

  function kaiLabi(juur, tekstiga, elemendiga) {
    if (juur.nodeType === 3) { if (!onVahelejaetavasAlas(juur)) tekstiga(juur); return; }
    if (juur.nodeType !== 1 || onVahelejaetavasAlas(juur)) return;
    var kaija = document.createTreeWalker(juur, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        return n.nodeType === 1 && jaetakseVahele(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var n = juur;
    do {
      if (n.nodeType === 3) tekstiga(n); else elemendiga(n);
    } while ((n = kaija.nextNode()));
  }
  function tolgiAla(juur) {
    kaiLabi(juur, tolgiTekst, function (el) {
      for (var i = 0; i < ATRIBUUDID.length; i++) if (el.hasAttribute(ATRIBUUDID[i])) tolgiAtribuut(el, ATRIBUUDID[i]);
    });
  }
  function taastaAla(juur) { kaiLabi(juur, taastaTekst, taastaAtribuudid); }

  /* Uued ja muutunud tekstid tõlgitakse kohe, kui leht on inglise keeles. */
  var vaatleja = new MutationObserver(function (kirjed) {
    if (keel !== 'en') return;
    for (var i = 0; i < kirjed.length; i++) {
      var k = kirjed[i];
      if (k.type === 'childList') {
        for (var j = 0; j < k.addedNodes.length; j++) tolgiAla(k.addedNodes[j]);
      } else if (k.type === 'characterData') {
        if (!onVahelejaetavasAlas(k.target)) tolgiTekst(k.target);
      } else if (k.type === 'attributes') {
        if (!onVahelejaetavasAlas(k.target)) tolgiAtribuut(k.target, k.attributeName);
      }
    }
  });
  vaatleja.observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ATRIBUUDID
  });

  function uuendaNupud() {
    var nupud = document.querySelectorAll('.keelevalik [data-keel]');
    for (var i = 0; i < nupud.length; i++) {
      nupud[i].setAttribute('aria-pressed', String(nupud[i].dataset.keel === keel));
    }
  }

  function maaraKeel(uus) {
    if (uus !== 'et' && uus !== 'en') return;
    try { localStorage.setItem(VOTI, uus); } catch (e) {}
    if (uus === keel) return;
    keel = uus;
    VH.keel = keel;
    document.documentElement.lang = keel;
    if (keel === 'en') tolgiAla(document.documentElement);
    else taastaAla(document.documentElement);
    uuendaNupud();
    /* Andmebaasist tulevad tekstid (kirjeldused, kogumikud) joonistatakse uuesti */
    window.dispatchEvent(new CustomEvent('vh-keel', { detail: { keel: keel } }));
  }

  VH.keel = keel;
  VH.t = t;
  VH.maaraKeel = maaraKeel;
  /* Andmebaasi tekstiväli valitud keeles: inglise keeles "<väli>En", kui see on täidetud */
  VH.lokaalne = function (kirje, vali) {
    if (!kirje) return '';
    if (keel === 'en' && kirje[vali + 'En']) return kirje[vali + 'En'];
    return kirje[vali];
  };

  document.documentElement.lang = keel;
  document.addEventListener('DOMContentLoaded', function () {
    if (keel === 'en') tolgiAla(document.documentElement);
    uuendaNupud();
    document.addEventListener('click', function (e) {
      var nupp = e.target.closest && e.target.closest('.keelevalik [data-keel]');
      if (nupp) maaraKeel(nupp.dataset.keel);
    });
  });
})();
