# Landing lead magnet: „12 kroków do sprzedaży mieszkania”

Copy poprawione wg checklisty psychologii zakupowej: zob. `reports/Audyt psychologiczny copy - landing lead magnet.md` (zmiany, odrzucone techniki, plan testów A/B).

Data: 4.12.2026. Część lejka **#31 Diagnoza sprzedaży mieszkania** (zob. `reports/Lejek - Diagnoza sprzedaży mieszkania.md`).

## Po co ten landing, skoro mamy Diagnozę?

Diagnoza wymaga danych mieszkania (adres, metraż, sytuacja). Checklista z briefu wymaga formularza **tylko z e-mailem**. To dwa różne progi wejścia, więc:

1. **Landing (ten folder)** zbiera e-maile osób na etapie „sprawdzam / myślę o sprzedaży” (zimny ruch, Meta Ads, posty, QR).
2. **Strona podziękowania** od razu proponuje Diagnozę w 24 h (zamiast płatnego tripwire'a, bo w pośrednictwie nie ma sensownego produktu za 27–47 zł).
3. **Sekwencja e-mail** (do napisania w narzędziu mailingowym) prowadzi do Diagnozy osoby, które nie kliknęły od razu.

## Pliki

| Plik | Co to jest |
|---|---|
| `index.html` | Landing + popup exit-intent |
| `dziekujemy.html` | Strona podziękowania (z blokadą wejścia bez zapisu) |
| `app.js` | Walidacja, wysyłka, popup, zdarzenia `dataLayer` |
| `styles.css` | Style; kolory marki w zmiennych na górze pliku |
| `checklista.html` → `checklista.pdf` | Lead magnet (źródło i gotowy PDF, 12 kroków) |
| `bonus-pytania-do-biura.html` → `.pdf` | Bonus-niespodzianka na stronie podziękowania (karta A4 do porównania 3 biur) |
| `polityka-prywatnosci.html` | **Szkielet** do uzupełnienia i weryfikacji prawnej |
| `assets/` | Okładka (SVG), favicon, apple-touch-icon, obraz OG 1200×630 |

Żółte pola z przerywaną ramką (`.ph`) to miejsca do uzupełnienia. Przed publikacją nie może zostać żadne:

```powershell
Select-String -Path landing-lead-magnet\*.html -Pattern '\[' | Select-Object LineNumber, Line
```

## Do uzupełnienia przed startem

1. **Dane biura i agenta**: nazwa, adres, NIP, zdjęcie, liczby (lata, transakcje), OC, stowarzyszenie.
2. **Opinie**: tylko prawdziwe, za zgodą autorów, z informacją, jak je weryfikujesz (link do profilu Google). Wymagają tego przepisy o nieuczciwych praktykach rynkowych (art. 6 ust. 4 pkt 7 i art. 7 pkt 25–26). Jeśli nie masz jeszcze opinii, usuń sekcję zamiast zostawiać zaślepki.
3. **Ocena Google i liczba sprzedaży** w pasku pod formularzem: realne dane albo usuń.
4. **`CONFIG.endpoint`** w `app.js`: webhook (Make, Zapier, n8n) lub endpoint narzędzia mailingowego. Dopóki jest pusty, formularz działa w **trybie demo** (nic nie wysyła, tylko przekierowuje).
5. **Wysyłka maila z PDF**: automat w narzędziu mailingowym („dziękujemy + link do PDF”), nadawca z Twojej domeny z SPF/DKIM/DMARC, żeby nie trafiać do spamu.
6. **Linki** na stronie podziękowania: strona Diagnozy, profil Google, FB, IG.
7. **Domena w meta canonical / og:url / og:image** w `index.html`.
8. **Polityka prywatności + baner cookies** (Consent Mode v2). Do sprawdzenia przez prawnika.
9. **PDF po uzupełnieniu danych**: wygeneruj ponownie:

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --no-pdf-header-footer --print-to-pdf="$PWD\landing-lead-magnet\checklista.pdf" "file:///$($PWD -replace '\\','/')/landing-lead-magnet/checklista.html"
```

## Przekazywane dane (JSON do endpointu)

`email`, `privacy_accepted`, `privacy_text`, `marketing_consent`, `marketing_text`, `source` (`hero` / `bottom` / `exit_popup`), `page`, `utm`, `submitted_at`. Treść zgody i data trafiają razem z e-mailem, żeby dało się wykazać zgodę (RODO art. 7 ust. 1).

**Zgody:** checkbox z polityką prywatności jest wymagany (wysyłka checklisty na żądanie). Zgoda na porady e-mail jest **osobna, dobrowolna i domyślnie odznaczona** (art. 398 PKE). Bez niej do takiej osoby wysyłasz tylko checklistę, bez newslettera.

## Analityka

Zdarzenia wysyłane do `dataLayer` (podepnij w GTM do GA4 i Meta Pixela):

| Zdarzenie | Kiedy |
|---|---|
| `lead_form_start` | pierwsze wpisanie znaku w pole e-mail |
| `lead_form_submit` | poprawne wysłanie (na landingu) |
| `exit_popup_view` / `exit_popup_close` | pokazanie i zamknięcie popupu (`trigger`, `method`) |
| `generate_lead` (+ `fbq('track','Lead')`) | strona podziękowania, **raz na zapis** (odświeżenie nie dubluje) |
| `file_download` | klik „Pobierz PDF teraz” |
| `diagnoza_click` | klik w Diagnozę na stronie podziękowania |

Główna konwersja w Meta Ads: `Lead`. Optymalizuj pod nią, ale oceniaj kampanie po kliknięciach w Diagnozę i podpisanych umowach (koszt podpisanej umowy).

## Wdrożenie i czysty adres /dziekujemy

Statyczne pliki, działa na każdym hostingu. Po wrzuceniu ustaw `CONFIG.thankYou = '/dziekujemy'` i:

- **Netlify**: działa od razu z „Pretty URLs” albo plik `_redirects`: `/dziekujemy  /dziekujemy.html  200`
- **Vercel**: `vercel.json` → `{ "cleanUrls": true }`
- **Apache** (`.htaccess`):
  ```
  RewriteEngine On
  RewriteRule ^dziekujemy/?$ dziekujemy.html [L]
  ```

Strona podziękowania ma `noindex`, a bez zapisu w tej sesji pokazuje komunikat z przyciskiem do formularza. To blokada „miękka” (po stronie przeglądarki): sam PDF jest dostępny pod bezpośrednim linkiem. Jeśli chcesz tego uniknąć, wysyłaj PDF tylko mailem z narzędzia mailingowego.

Podgląd lokalny: `python -m http.server 8765 --directory landing-lead-magnet` → http://localhost:8765

## Zgodność z checklistą z briefu

| Wymaganie | Stan |
|---|---|
| Nagłówek ≤10 słów z liczbą | ✅ „12 kroków, żeby sprzedać mieszkanie bez kosztownych błędów” (8 słów) |
| Podtytuł, mockup, 3–5 korzyści | ✅ podtytuł, okładka SVG, 5 korzyści |
| Formularz: tylko e-mail, label, placeholder | ✅ |
| Walidacja na bieżąco, błędy po polsku | ✅ m.in. brak @, zły format, podpowiedź literówki (gmial.com → gmail.com) |
| Autofocus, `autocomplete="email"` | ✅ autofocus tylko na komputerze (na telefonie klawiatura zasłoniłaby nagłówek) |
| Checkbox RODO + informacja o prywatności | ✅ wymagany + osobna dobrowolna zgoda marketingowa + nota pod przyciskiem |
| CTA w 1. osobie, 2–5 słów, ≥50 px (56 px mobile) | ✅ „Pobierz moją checklistę”, 56 px |
| CTA nad linią załamania + powtórzone na dole | ✅ sprawdzone na 1366×768 i 375×812 |
| Dowód społeczny, autorytet autora | ⚠️ sekcje są, **dane do uzupełnienia** (tylko prawdziwe) |
| Meta, OG, favicon | ✅ (uzupełnij domenę) |
| Responsywność, bez menu, minimalna stopka, jedno CTA | ✅ |
| Popup: inny nagłówek 6–8 słów, tylko e-mail | ✅ „Wychodzisz? Nie wystawiaj mieszkania bez tej listy” (7 słów) |
| Popup: X ≥32 px, tło rgba(0,0,0,.7) | ✅ X 44 px; zamyka też klik w tło, Esc, „Nie, dziękuję” |
| Popup: raz na sesję + cookie, nigdy przy wejściu | ✅ sesja + cookie `lm_popup` 14 dni; uzbraja się po 8 s; nie pokazuje się po zapisie ani podczas pisania |
| Popup na telefonie | ✅ po przewinięciu ≥50% i powrocie w górę o 400 px albo po 45 s |
| Podziękowanie: potwierdzenie, spam, przycisk pobrania | ✅ |
| „Co teraz?”, element zaufania, opcjonalny tripwire | ✅ Diagnoza w 24 h zamiast tripwire'a, opinie, miejsce na wideo |
| Zdarzenie Lead GA/Pixel | ✅ przez `dataLayer` / `fbq` (wymaga wklejenia tagów) |
| Czysty URL /dziekujemy, brak wejścia bez formularza | ✅ konfiguracja serwera powyżej; blokada miękka |

## Test końcowy (zrób po wdrożeniu)

- [ ] Zapis z 3 formularzy (góra, dół, popup) dociera do narzędzia mailingowego z poprawnym `source` i treścią zgód.
- [ ] Mail z PDF przychodzi na Gmail, Onet, WP, Interię i Outlook (sprawdź spam i zakładkę Oferty).
- [ ] `generate_lead` widoczne w GA4 DebugView, `Lead` w Meta Events Manager (Test Events).
- [ ] Popup: pojawia się przy wyjściu kursorem, nie pojawia się ponownie po zamknięciu (także po odświeżeniu) ani po zapisie.
- [ ] Wejście wprost na /dziekujemy pokazuje komunikat zamiast podziękowania.
- [ ] Telefon (iOS Safari, Android Chrome): przycisk widoczny bez przewijania, klawiatura e-mail, brak przewijania w bok.
- [ ] PageSpeed Insights mobile ≥ 90; podgląd linku w Messengerze/WhatsAppie pokazuje obraz OG.
- [ ] Brak żółtych zaślepek `[...]` na stronach i w PDF.

## Kierunek wizualny

„Spokojny notariusz”: rzeczowy, ciepły, pewny. Wszystkie wartości są w zmiennych na górze `styles.css`.

- **Paleta:** ciepłe, papierowe tło (`--cream`, `--sand`), granat zaufania (`--harbor`), **jeden akcent** `--ember` tylko dla CTA i liczby w nagłówku. Stonowane `--brick` (strata) i `--sage` (rozwiązanie) występują wyłącznie w sekcji „koszt błędu” i w walidacji.
- **Typografia:** szeryf w nagłówkach (Iowan / Palatino / Georgia, czcionki systemowe, bez Google Fonts, więc bez transferu IP do Google), systemowy sans w treści, interlinia 1,65, szerokość tekstu do ~60 znaków.
- **Rytm 8 px** (`--s1`…`--s7`), sekcje po 96 px na desktopie.
- **Asymetria:** hero 7/5, schodkowe karty kosztów, lepka kolumna przy liście 12 kroków, jedna duża opinia plus dwie mniejsze, ciemne dolne CTA na pełną szerokość.
- **Ruch:** łagodne pojawianie się sekcji (IntersectionObserver), hover tylko na urządzeniach z kursorem, wszystko wyłączone przy `prefers-reduced-motion`. Formularz w hero nie jest animowany, żeby CTA było widoczne od pierwszej klatki.
