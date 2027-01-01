// Akademi dersleri ve günün ipuçları. [[As Ks]] biçimi kart olarak çizilir.
(function (PG) {
  const list = [
    {
      id: 'kurallar', icon: '📜', title: "Texas Hold'em'in Akışı", mins: 4, html: `
<p>Her oyuncuya <b>2 kapalı kart</b> dağıtılır. Ortaya herkesin kullandığı <b>5 açık kart</b> (board) üç aşamada açılır. Elin, bu 7 karttan seçtiğin <b>en iyi 5 kart</b>tır.</p>
<h3>Sokaklar (bahis turları)</h3>
<ol>
<li><b>Preflop</b> — sadece kendi 2 kartın var.</li>
<li><b>Flop</b> — 3 kart açılır. [[Kh 7d 2c]]</li>
<li><b>Turn</b> — 4. kart.</li>
<li><b>River</b> — 5. ve son kart. Sonra <b>showdown</b>.</li>
</ol>
<h3>Blindlar ve Dealer</h3>
<p>Dealer butonunun (<b>D</b>) solundaki oyuncu <b>küçük blind</b> (SB), onun solundaki <b>büyük blind</b> (BB) zorunlu bahis koyar. Buton her el bir sola kayar; böylece herkes sırayla her pozisyonda oynar.</p>
<h3>Seçeneklerin</h3>
<ul>
<li><b>Çekil (Fold)</b> — kartlarını bırak, pottaki hakkından vazgeç.</li>
<li><b>Pas (Check)</b> — bahis yoksa sırayı geçir.</li>
<li><b>Gör (Call)</b> — mevcut bahsi eşitle.</li>
<li><b>Bahis / Artır (Bet / Raise)</b> — ilk bahsi koy ya da bahsi yükselt.</li>
<li><b>All-in</b> — tüm chiplerini ortaya koy.</li>
</ul>
<p class="note">No-Limit'te istediğin kadar bahis yapabilirsin; ancak bir artış en az önceki artış kadar olmalıdır.</p>` },
    {
      id: 'siralama', icon: '🏆', title: 'El Sıralaması', mins: 3, html: `
<p>Güçlüden zayıfa:</p>
<ol class="ranking">
<li><b>Sıralı Renk</b> (Royal Floş en tepede) [[Ts Js Qs Ks As]]</li>
<li><b>Kare</b> [[9c 9d 9h 9s Kd]]</li>
<li><b>Ful</b> — üçlü + per [[Qh Qd Qc 4s 4h]]</li>
<li><b>Renk</b> — aynı renk 5 kart [[2d 7d 9d Jd Kd]]</li>
<li><b>Kent</b> — 5 ardışık kart [[5c 6d 7h 8s 9c]]</li>
<li><b>Üçlü</b> [[7s 7h 7d Ac 2h]]</li>
<li><b>Döper</b> — iki per [[Jc Jd 5h 5s 9c]]</li>
<li><b>Per</b> [[Ah Ad Kc 8s 3h]]</li>
<li><b>Yüksek Kart</b> [[Ac Jd 9h 6s 2c]]</li>
</ol>
<h3>Kicker (yan kart)</h3>
<p>Aynı kategoride eşitlik olursa kalan kartlara sırayla bakılır. [[Ah Kd]] ile [[Ac Qs]] board'da As varsa: ikisi de As peri, ama Papaz kicker'ı kazanır.</p>
<p class="note">Hafıza ipucu: <b>Renk, Kentten güçlüdür</b> — çünkü daha nadirdir.</p>` },
    {
      id: 'pozisyon', icon: '🪑', title: 'Pozisyon: En Büyük Silahın', mins: 4, html: `
<p>Flop'tan sonra <b>son konuşan</b> oyuncu, rakiplerinin ne yaptığını görerek karar verir. Bu bilgi avantajına <b>pozisyon</b> denir.</p>
<h3>6 kişilik masada pozisyonlar</h3>
<ul>
<li><b>UTG</b> (Under the Gun) — preflop ilk konuşan, en kötü pozisyon. Sıkı oyna.</li>
<li><b>HJ</b> (Hijack) — orta pozisyon.</li>
<li><b>CO</b> (Cutoff) — butondan önce, iyi pozisyon.</li>
<li><b>BTN</b> (Buton) — en iyi pozisyon. Postflop hep son konuşur. En geniş oyna.</li>
<li><b>SB / BB</b> — blindlar; postflop ilk konuşurlar, dezavantajlıdırlar.</li>
</ul>
<p class="note">Kural: <b>Pozisyon iyileştikçe oynadığın el sayısını artır.</b> Butonda UTG'nin neredeyse iki katı el açabilirsin.</p>` },
    {
      id: 'preflop', icon: '🧭', title: 'Preflop: Hangi Ellerle Oynamalı?', mins: 6, html: `
<p>Başlangıçta en çok para, kötü ellerle oyuna girerek kaybedilir. Basit ve güçlü bir araç: <b>Chen formülü</b>.</p>
<h3>Chen puanı</h3>
<ol>
<li>En yüksek kartın puanı: A=10, K=8, Q=7, J=6, 10-2 = değerinin yarısı.</li>
<li>Per ise puanı ikiye katla (en az 5). [[Ks Kh]] = 16</li>
<li>Aynı renk (suited): +2</li>
<li>Kartlar arası boşluk: 1 → −1, 2 → −2, 3 → −4, 4+ → −5</li>
<li>İki kart da Q'dan küçük ve ardışık/tek boşluklu: +1</li>
<li>Yarımları yukarı yuvarla.</li>
</ol>
<p>Örnek: [[Ts 9s]] → 5 (T) + 2 (suited) + 1 (küçük ardışık) = <b>8</b>.</p>
<div data-chen-calc></div>
<h3>Açılış eşikleri (bu oyunda)</h3>
<p>Herkes sana kadar çekildiyse, Chen puanın bu eşiğe eşit ya da büyükse <b>~3BB artırarak aç</b>, değilse çekil:</p>
<p><b>UTG 8 · HJ 7 · CO 6 · BTN 5 · SB 6</b></p>
<div data-range-demo></div>
<p class="note">Altın kural: <b>Limp yapma.</b> Ya artırarak gir, ya çekil. Artırmak sana iki kazanma yolu verir: rakiplerin çekilir ya da en iyi elle kazanırsın.</p>` },
    {
      id: 'potoran', icon: '🧮', title: 'Pot Oranı ve Equity', mins: 5, html: `
<p><b>Equity</b>, potun sana düşen payıdır: elin kartlar sonuna kadar açılırsa ne sıklıkla kazanır?</p>
<p><b>Pot oranı</b>, call'un kârlı olması için gereken minimum equity'yi söyler:</p>
<p class="formula">Gereken equity = Call miktarı / (Pot + Rakip bahsi + Call)</p>
<p>Örnek: Pot 100, rakip 50 bahis yaptı. 50 ödeyip 200'lük potu kazanmaya çalışıyorsun → 50/200 = <b>%25</b>.</p>
<h3>Ezberle</h3>
<table class="tbl"><tr><th>Bahis büyüklüğü</th><th>Gereken equity</th></tr>
<tr><td>Pot'un ¼'ü</td><td>%17</td></tr><tr><td>Pot'un ⅓'ü</td><td>%20</td></tr>
<tr><td>Pot'un ½'si</td><td>%25</td></tr><tr><td>Pot'un ¾'ü</td><td>%30</td></tr>
<tr><td>Pot kadar</td><td>%33</td></tr><tr><td>2× pot</td><td>%40</td></tr></table>
<p class="note">Equity &gt; gereken equity ise call uzun vadede kâr getirir — bu elde kaybetsen bile. Poker tek el değil, binlerce elin toplamıdır.</p>` },
    {
      id: 'outs', icon: '🎯', title: 'Outs ve 2–4 Kuralı', mins: 4, html: `
<p><b>Out</b>, elini kazanan ele çevirecek kalan karttır.</p>
<h3>Yaygın draw'lar</h3>
<ul>
<li>Renk draw'ı: <b>9 out</b> [[Ah Kh]] + [[7h 2h Qc]]</li>
<li>Açık uçlu kent (OESD): <b>8 out</b> [[8c 9d]] + [[Th Jc 2s]]</li>
<li>İç kent (gutshot): <b>4 out</b></li>
<li>Set → Ful/Kare (flop): <b>7 out</b></li>
<li>Renk + açık uçlu kent: <b>15 out</b> — çoğu zaman favorisin!</li>
</ul>
<h3>2–4 Kuralı</h3>
<p>Flop'ta, river'a kadar tüm kartları göreceksen: <b>outs × 4</b>. Tek kart için (turn'den river'a ya da sadece bir sonraki kart): <b>outs × 2</b>.</p>
<p>9 out ile flop'ta ≈ %36, tek kartta ≈ %18.</p>
<p class="note">Dikkat: "kirli" outlar rakibe de yarayabilir. Örn. board'u eşleyen kart rakibine ful verebilir.</p>` },
    {
      id: 'cbet', icon: '🔁', title: 'İnisiyatif ve Devam Bahsi', mins: 4, html: `
<p>Preflop'ta artıran oyuncu <b>inisiyatif</b> sahibidir. Flop'ta yeniden bahis yapmasına <b>c-bet</b> (devam bahsi) denir. Rakiplerin çoğu zaman flop'u ıskalar (~%65), bu yüzden c-bet sık işe yarar.</p>
<h3>Board dokusu</h3>
<ul>
<li><b>Kuru board</b> [[Kd 7s 2c]] — draw az. Küçük c-bet (pot'un ⅓'ü) çok etkili.</li>
<li><b>Islak board</b> [[9h 8h 7c]] — kent/renk draw'ları bol. Daha seçici ol; bahis yaparsan büyük yap (⅔ pot).</li>
</ul>
<p class="note">Çoklu potta (3+ oyuncu) c-bet sıklığını azalt: birinin isabet etmiş olma ihtimali artar.</p>` },
    {
      id: 'blof', icon: '🎭', title: 'Blöf ve Yarı-Blöf', mins: 5, html: `
<p><b>Blöf</b>: zayıf elle rakibi daha iyi elini bırakmaya zorlamak. <b>Yarı-blöf</b>: şu an zayıf ama gelişme şansı olan elle (draw) bahis yapmak.</p>
<h3>Yarı-blöf neden güçlü?</h3>
<p>İki yoldan kazanırsın: rakip çekilir (<b>fold equity</b>) ya da draw'ın tamamlanır. Renk draw'ı ile flop'ta bahis klasik örnektir.</p>
<h3>Blöf matematiği</h3>
<p class="formula">Gereken başarı oranı = Bahis / (Pot + Bahis)</p>
<p>Pot kadar bahisle blöf, rakip %50'den sık çekiliyorsa kârlıdır. Yarım pot ile %33 yeterli.</p>
<h3>Ne zaman blöf yapma</h3>
<ul><li>Call istasyonlarına (masada: <b>Martı</b>) karşı.</li><li>Çok oyunculu potlarda.</li><li>Hikayen tutarsızsa (önceki aksiyonların güçlü eli temsil etmiyorsa).</li></ul>` },
    {
      id: 'rakipler', icon: '🕵️', title: 'Rakip Tipleri ve Sömürü', mins: 5, html: `
<p>Oyuncuları iki eksende sınıflandırabilirsin: <b>Sıkı / Gevşek</b> (kaç el oynar) ve <b>Pasif / Agresif</b> (ne sıklıkla bahis/artırma yapar).</p>
<table class="tbl"><tr><th></th><th>Pasif</th><th>Agresif</th></tr>
<tr><th>Sıkı</th><td>🪨 Kaya — bahis yaparsa güçlüdür</td><td>🦊 Tilki — en zorlu tip</td></tr>
<tr><th>Gevşek</th><td>🐦 Martı — her şeyi görür</td><td>⚡ Şimşek — sürekli baskı</td></tr></table>
<h3>İstatistikler</h3>
<ul><li><b>VPIP</b>: Gönüllü olarak pota para koyduğu ellerin yüzdesi. ~%20–25 sağlıklı.</li>
<li><b>PFR</b>: Preflop artırdığı ellerin yüzdesi. VPIP'e yakın olması iyidir.</li></ul>
<p class="note">Kendi VPIP/PFR değerlerini <b>Gelişim</b> sayfasında takip edebilirsin.</p>` },
    {
      id: 'zihin', icon: '🧘', title: 'Zihin Oyunu: Tilt ve Varyans', mins: 4, html: `
<p>Poker'de kısa vadede şans (<b>varyans</b>) büyüktür. Doğru karar verip kaybedebilir, yanlış karar verip kazanabilirsin.</p>
<h3>Sonuca değil karara odaklan</h3>
<p>"Bu eli kazandım mı?" yerine "Bu kararı verdiğim bilgilerle doğru muydu?" diye sor. Koçun el sonu değerlendirmesi tam olarak bunu yapar.</p>
<h3>Tilt</h3>
<p>Kayıplardan sonra duygusal, agresif ve kötü kararlar verme hali. Belirtileri: intikam isteği, normalde oynamayacağın ellerle oyuna girmek, hızlı karar vermek.</p>
<p><b>Çözüm:</b> Kısa mola, nefes, rutine dön. Seansı küçük ve düzenli tut.</p>
<h3>Günlük rutin</h3>
<ol><li>Isınma (2–3 dk)</li><li>Tek bir beceriye odaklan (5 dk)</li><li>Odaklı masa seansı (10–15 dk)</li><li>Bir ders veya gözden geçirme (3–5 dk)</li></ol>
<p class="note">Az ama her gün, yoğun ama ara sıra pratikten çok daha etkilidir.</p>` },
  ];

  const tips = [
    'Butonda oynadığın el sayısı UTG\'nin yaklaşık iki katı olabilir.',
    'Limp yapma: ya artır ya çekil.',
    'Pot kadar bahise call için %33 equity gerekir.',
    'Renk draw\'ı 9 out: flop\'ta ≈ %36, tek kartta ≈ %18.',
    'Call istasyonuna blöf yapma; ona değer bahsi yap.',
    'Kuru board\'da küçük c-bet, ıslak board\'da büyük c-bet.',
    'Sonuca değil karara odaklan: doğru kararlar uzun vadede kazandırır.',
    'Kaya bahis yapıyorsa, genelde gerçekten güçlüdür.',
    'Güçlü elle pas geçmek değer kaybettirir; bahis yap.',
    'Kicker\'ını unutma: A-K, A-Q\'yu As perinde yener.',
    'Çok oyunculu potlarda blöf yapma, değer için oyna.',
    'Aynı renk olmak eli sadece ~%2–3 güçlendirir; küçük suited kartları abartma.',
    'Per vs iki üst kart preflop all-in: neredeyse yazı-tura (~%55/45).',
    'Tilt hissediyorsan mola ver; masadan kalkmak da bir hamledir.',
    'Pozisyon dışında daha sıkı, pozisyonda daha geniş oyna.',
    'Big blind\'da iyi fiyat alıyorsan daha geniş savun.',
    'Yarı-blöf iki yoldan kazanır: fold equity + draw.',
    'Rakibin tipini önce gözlemle, sonra sömür.',
    'Kısa ve düzenli seanslar, uzun ve yorgun seanslardan iyidir.',
    'River\'da sadece daha kötü ellerin call edebileceği durumlarda değer bahsi yap.',
  ];

  // ---------------- English
  const EN = {
    kurallar: { title: "How Texas Hold'em Works", html: `
<p>Each player gets <b>2 face-down cards</b>. Then <b>5 community cards</b> (the board) are dealt face up in three stages. Your hand is the <b>best 5 cards</b> you can make from these 7.</p>
<h3>Streets (betting rounds)</h3>
<ol>
<li><b>Preflop</b> — you only have your 2 cards.</li>
<li><b>Flop</b> — 3 cards are dealt. [[Kh 7d 2c]]</li>
<li><b>Turn</b> — the 4th card.</li>
<li><b>River</b> — the 5th and final card. Then comes the <b>showdown</b>.</li>
</ol>
<h3>Blinds and the dealer</h3>
<p>The player to the left of the dealer button (<b>D</b>) posts the <b>small blind</b> (SB) and the next player the <b>big blind</b> (BB) — forced bets. The button moves one seat left every hand, so everyone plays every position in turn.</p>
<h3>Your options</h3>
<ul>
<li><b>Fold</b> — give up your cards and your claim to the pot.</li>
<li><b>Check</b> — pass when there's no bet.</li>
<li><b>Call</b> — match the current bet.</li>
<li><b>Bet / Raise</b> — make the first bet, or increase it.</li>
<li><b>All-in</b> — put all your chips in.</li>
</ul>
<p class="note">In No-Limit you can bet any amount, but a raise must be at least as large as the previous raise.</p>` },
    siralama: { title: 'Hand Rankings', html: `
<p>From strongest to weakest:</p>
<ol class="ranking">
<li><b>Straight Flush</b> (Royal Flush at the top) [[Ts Js Qs Ks As]]</li>
<li><b>Four of a Kind</b> [[9c 9d 9h 9s Kd]]</li>
<li><b>Full House</b> — three of a kind + a pair [[Qh Qd Qc 4s 4h]]</li>
<li><b>Flush</b> — 5 cards of the same suit [[2d 7d 9d Jd Kd]]</li>
<li><b>Straight</b> — 5 consecutive cards [[5c 6d 7h 8s 9c]]</li>
<li><b>Three of a Kind</b> [[7s 7h 7d Ac 2h]]</li>
<li><b>Two Pair</b> [[Jc Jd 5h 5s 9c]]</li>
<li><b>Pair</b> [[Ah Ad Kc 8s 3h]]</li>
<li><b>High Card</b> [[Ac Jd 9h 6s 2c]]</li>
</ol>
<h3>Kicker</h3>
<p>When two hands are in the same category, the remaining cards are compared in order. With an Ace on the board, [[Ah Kd]] and [[Ac Qs]] both have a pair of Aces, but the King kicker wins.</p>
<p class="note">Memory tip: <b>a flush beats a straight</b> — because it's rarer.</p>` },
    pozisyon: { title: 'Position: Your Biggest Weapon', html: `
<p>After the flop, the player who <b>acts last</b> decides after seeing what the opponents did. This information edge is called <b>position</b>.</p>
<h3>Positions at a 6-max table</h3>
<ul>
<li><b>UTG</b> (Under the Gun) — first to act preflop, the worst position. Play tight.</li>
<li><b>HJ</b> (Hijack) — middle position.</li>
<li><b>CO</b> (Cutoff) — right before the button, a good position.</li>
<li><b>BTN</b> (Button) — the best position. Always acts last postflop. Play your widest range here.</li>
<li><b>SB / BB</b> — the blinds; they act first postflop and are at a disadvantage.</li>
</ul>
<p class="note">Rule: <b>the better your position, the more hands you play.</b> On the button you can open almost twice as many hands as UTG.</p>` },
    preflop: { title: 'Preflop: Which Hands to Play?', html: `
<p>Beginners lose the most money by entering pots with bad hands. A simple, powerful tool: the <b>Chen formula</b>.</p>
<h3>Chen score</h3>
<ol>
<li>Score your highest card: A=10, K=8, Q=7, J=6, 10 to 2 = half their value.</li>
<li>For a pair, double it (minimum 5). [[Ks Kh]] = 16</li>
<li>Suited: +2</li>
<li>Gap between the cards: 1 → −1, 2 → −2, 3 → −4, 4+ → −5</li>
<li>Both cards below Q with a 0–1 gap: +1</li>
<li>Round halves up.</li>
</ol>
<p>Example: [[Ts 9s]] → 5 (T) + 2 (suited) + 1 (small connectors) = <b>8</b>.</p>
<div data-chen-calc></div>
<h3>Opening thresholds (in this game)</h3>
<p>If everyone folds to you and your Chen score is at or above the threshold, <b>open with a ~3BB raise</b>; otherwise fold:</p>
<p><b>UTG 8 · HJ 7 · CO 6 · BTN 5 · SB 6</b></p>
<div data-range-demo></div>
<p class="note">Golden rule: <b>don't limp.</b> Either raise or fold. Raising gives you two ways to win: your opponents fold, or you win with the best hand.</p>` },
    potoran: { title: 'Pot Odds and Equity', html: `
<p><b>Equity</b> is your share of the pot: how often does your hand win if all the cards are dealt out?</p>
<p><b>Pot odds</b> tell you the minimum equity a call needs to be profitable:</p>
<p class="formula">Required equity = Call amount / (Pot + Opponent's bet + Call)</p>
<p>Example: the pot is 100 and your opponent bets 50. You pay 50 to win a 200 pot → 50/200 = <b>25%</b>.</p>
<h3>Memorize</h3>
<table class="tbl"><tr><th>Bet size</th><th>Required equity</th></tr>
<tr><td>¼ pot</td><td>17%</td></tr><tr><td>⅓ pot</td><td>20%</td></tr>
<tr><td>½ pot</td><td>25%</td></tr><tr><td>¾ pot</td><td>30%</td></tr>
<tr><td>Pot</td><td>33%</td></tr><tr><td>2× pot</td><td>40%</td></tr></table>
<p class="note">If your equity &gt; the required equity, the call makes money in the long run — even if you lose this hand. Poker isn't one hand, it's the sum of thousands.</p>` },
    outs: { title: 'Outs and the Rule of 2 and 4', html: `
<p>An <b>out</b> is a remaining card that turns your hand into a winner.</p>
<h3>Common draws</h3>
<ul>
<li>Flush draw: <b>9 outs</b> [[Ah Kh]] + [[7h 2h Qc]]</li>
<li>Open-ended straight draw (OESD): <b>8 outs</b> [[8c 9d]] + [[Th Jc 2s]]</li>
<li>Gutshot (inside straight draw): <b>4 outs</b></li>
<li>Set → full house/quads (on the flop): <b>7 outs</b></li>
<li>Flush + open-ended straight draw: <b>15 outs</b> — often you're the favorite!</li>
</ul>
<h3>The rule of 2 and 4</h3>
<p>On the flop, if you'll see both remaining cards: <b>outs × 4</b>. For a single card (turn to river, or just the next card): <b>outs × 2</b>.</p>
<p>9 outs on the flop ≈ 36%, for one card ≈ 18%.</p>
<p class="note">Watch out: "dirty" outs can help your opponent too. A card that pairs the board might give them a full house.</p>` },
    cbet: { title: 'Initiative and the Continuation Bet', html: `
<p>The player who raised preflop has the <b>initiative</b>. Betting again on the flop is called a <b>c-bet</b> (continuation bet). Opponents miss the flop most of the time (~65%), so c-bets work often.</p>
<h3>Board texture</h3>
<ul>
<li><b>Dry board</b> [[Kd 7s 2c]] — few draws. A small c-bet (⅓ pot) is very effective.</li>
<li><b>Wet board</b> [[9h 8h 7c]] — lots of straight and flush draws. Be more selective; if you bet, bet bigger (⅔ pot).</li>
</ul>
<p class="note">In multiway pots (3+ players) c-bet less often: it's more likely someone connected.</p>` },
    blof: { title: 'Bluffs and Semi-Bluffs', html: `
<p><b>Bluff</b>: making an opponent fold a better hand while you hold a weak one. <b>Semi-bluff</b>: betting a hand that's weak now but can improve (a draw).</p>
<h3>Why is the semi-bluff so strong?</h3>
<p>You win two ways: your opponent folds (<b>fold equity</b>) or your draw comes in. Betting a flush draw on the flop is the classic example.</p>
<h3>Bluff math</h3>
<p class="formula">Required success rate = Bet / (Pot + Bet)</p>
<p>A pot-sized bluff is profitable if your opponent folds more than 50% of the time. With a half-pot bet, 33% is enough.</p>
<h3>When not to bluff</h3>
<ul><li>Against calling stations (at this table: <b>Gull</b>).</li><li>In multiway pots.</li><li>When your story doesn't add up (your earlier actions don't represent a strong hand).</li></ul>` },
    rakipler: { title: 'Player Types and Exploitation', html: `
<p>You can classify players on two axes: <b>Tight / Loose</b> (how many hands they play) and <b>Passive / Aggressive</b> (how often they bet and raise).</p>
<table class="tbl"><tr><th></th><th>Passive</th><th>Aggressive</th></tr>
<tr><th>Tight</th><td>🪨 Rock — strong when it bets</td><td>🦊 Fox — the toughest type</td></tr>
<tr><th>Loose</th><td>🐦 Gull — calls everything</td><td>⚡ Bolt — constant pressure</td></tr></table>
<h3>Stats</h3>
<ul><li><b>VPIP</b>: the percentage of hands where a player voluntarily puts money in the pot. ~20–25% is healthy.</li>
<li><b>PFR</b>: the percentage of hands raised preflop. Ideally close to VPIP.</li></ul>
<p class="note">Track your own VPIP/PFR on the <b>Progress</b> page.</p>` },
    zihin: { title: 'The Mental Game: Tilt and Variance', html: `
<p>In poker, short-term luck (<b>variance</b>) is huge. You can make the right decision and lose, or the wrong one and win.</p>
<h3>Focus on decisions, not results</h3>
<p>Instead of "Did I win this hand?", ask "Was this the right decision with the information I had?" The coach's end-of-hand review does exactly that.</p>
<h3>Tilt</h3>
<p>Emotional, over-aggressive, poor decision-making after losses. Signs: wanting revenge, playing hands you normally wouldn't, deciding too fast.</p>
<p><b>Fix:</b> a short break, breathe, return to your routine. Keep sessions short and regular.</p>
<h3>Daily routine</h3>
<ol><li>Warm-up (2–3 min)</li><li>Focus on one skill (5 min)</li><li>Focused table session (10–15 min)</li><li>A lesson or review (3–5 min)</li></ol>
<p class="note">A little every day beats a lot once in a while.</p>` },
  };
  const tipsEN = [
    'On the button you can play roughly twice as many hands as UTG.',
    "Don't limp: either raise or fold.",
    'Calling a pot-sized bet needs 33% equity.',
    'A flush draw has 9 outs: ≈ 36% on the flop, ≈ 18% for one card.',
    "Don't bluff a calling station; value bet it instead.",
    'Small c-bets on dry boards, bigger c-bets on wet boards.',
    'Focus on decisions, not results: good decisions win in the long run.',
    "If the Rock bets, it's usually really strong.",
    'Checking a strong hand loses value; bet it.',
    "Don't forget your kicker: A-K beats A-Q when both pair the Ace.",
    "Don't bluff in multiway pots; play for value.",
    'Being suited only adds ~2–3%; don\'t overrate small suited cards.',
    'Pair vs two overcards all-in preflop: nearly a coin flip (~55/45).',
    'Feeling tilt? Take a break; leaving the table is also a move.',
    'Play tighter out of position and wider in position.',
    "Defend wider from the big blind when you're getting a good price.",
    'A semi-bluff wins two ways: fold equity + the draw.',
    'Observe your opponent\'s type first, then exploit it.',
    'Short, regular sessions beat long, tired ones.',
    'Value bet the river only when worse hands can call.',
  ];
  if (PG.lang === 'en') {
    for (const l of list) if (EN[l.id]) Object.assign(l, EN[l.id]);
    tips.splice(0, tips.length, ...tipsEN);
  }

  PG.lessons = { list, tips, byId: Object.fromEntries(list.map(l => [l.id, l])) };
})(globalThis.PG = globalThis.PG || {});
