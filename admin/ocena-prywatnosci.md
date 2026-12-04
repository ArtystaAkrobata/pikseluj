# Ocena uzasadnionego interesu – liczniki stron wejściowych Pikseluj

Data opracowania: 2026-12-04. Status: projekt oceny dla administratora, warunkowo korzystny; nie jest opinią prawną ani potwierdzeniem warunków konta. Obejmuje wyłącznie dwa publiczne zasoby wersji rodzinnej: /otworz (powitanie) i /qr (instrukcja instalacji). Nie obejmuje szczegółowej telemetrii, praw do grafik, pozostałych usług ani całej aplikacji.

## 1. Cel
Ocena zainteresowania aplikacją i użyteczności materiałów udostępniania, aby planować rozwój. Nie reklamy, profilowanie, unikalni użytkownicy, identyfikacja dzieci ani przekazywanie liczników reklamodawcom.

## 2. Niezbędność
Zliczanie zwykłych żądań dwóch odrębnych, rzeczywiście wyświetlanych stron pozwala mierzyć wykorzystanie tych zasobów. Bez pomiaru nie ma porównywalnych danych ilościowych. Dobrowolne ankiety i szczegółowa telemetria za zgodą nie dają równie kompletnego obrazu żądań. Pomiar nie pobiera dodatkowych danych z urządzenia, nie używa IP do statystyk, nie dodaje identyfikatorów do URL, nie korzysta z cookies, localStorage, pikseli śledzących, fingerprintingu ani dodatkowych wywołań analitycznych. Zapis tylko dnia, rodzaju strony i sumy żądań. Bezpośredni adres gry omija pomiar. Nie liczymy użytkowników, instalacji, skanów bez żądania HTTP ani faktycznego wejścia do gry; boty mogą zawyżać wyniki.

## 3. Równowaga interesów
Dzieci wymagają szczególnej ochrony (art. 6 ust. 1 lit. f i motyw 38 RODO). Mogą nie oczekiwać analityki, a dostawcy infrastruktury widzą dane techniczne połączenia. Zabezpieczenia: wspólne adresy bez indywidualnych identyfikatorów, brak śledzenia zachowania, brak dodatkowego odczytu urządzenia, widoczna informacja na stronach wejścia i w aplikacji, informacja przy rozpowszechnianiu linków oraz kodów QR, alternatywny link bez licznika, kontakt i prawo sprzeciwu, ograniczony dostęp do panelu, wyłączone Observability, 365 dni retencji zbiorczych sum z automatycznym czyszczeniem. Kopie D1 mogą przechowywać rekordy dłużej przez okres odtwarzania (7 dni Free / 30 dni Paid). Dane techniczne dostawców podlegają ich odrębnym zasadom. Wyłączony pomiar nadal udostępnia obie strony. Przed rozpowszechnianiem poinformować, że liczone są żądania, a nie osoby, oraz udostępnić bezpośredni link i /prywatnosc.

## 4. Art. 399 PKE i ePrivacy
Ocena dotyczy wyłącznie zwykłych żądań rzeczywistych zasobów, bez odczytu lub zapisu informacji na urządzeniu w celu analityki. EROD 2/2023 v2, pkt 49–56, traktuje szeroko mechanizmy śledzenia URL i IP; sam brak cookies ani anonimowość licznika nie rozstrzygają obowiązku zgody. Dlatego nie wolno dodawać parametrów śledzących ani analizować nagłówków i IP do pomiaru. Zmiana na taki mechanizm wymaga ponownej oceny i, jeśli właściwe, zgody. Odrębnie ocenić inne elementy aplikacji.

## 5. Dostawcy i decyzja administratora
Cloudflare DPA jest według dostawcy włączona do standardowej umowy samoobsługowej i zawiera mechanizmy transferu. Potwierdzić na koncie obowiązujące warunki, zakres ról, właściwe zabezpieczenia transferów i brak dodatkowych logów/śledzenia dla tych stron. Jurysdykcja D1 nie ogranicza sama w sobie wykonania Workera do EOG. GitHub Pages rejestruje IP ze względów bezpieczeństwa. Odpowiedzieć na sprzeciwy; nie zbierać dodatkowych identyfikatorów wyłącznie po to, aby rozpoznać osobę. Przy zmianie celu, wzroście skali lub dodaniu identyfikatorów ponownie ocenić ryzyko, podstawę i ewentualny obowiązek DPIA; wąskie zagregowane liczniki same nie tworzą profili, jednak dzieci są grupą szczególnie narażoną. Ta ocena nie przesądza o obowiązku DPIA dla całej aplikacji.

Wniosek: warunkowo można rozważyć uzasadniony interes dla obsługi pomiaru, jeśli dotyczy danych osobowych, przy utrzymaniu opisanych zabezpieczeń. Administrator potwierdza fakty i wynik oceny przed publicznym uruchomieniem; w razie wątpliwości utrzymuje BASIC_TRAFFIC_ENABLED=no. Włączenie przez ustawienie yes w Cloudflare po weryfikacji. Nie traktować tego pliku jako certyfikatu zgodności.

## 6. Decyzja administratora – 2026-12-04
Administrator zaakceptował przedstawioną ocenę prywatności w rozmowie z asystentem (odpowiedź: „Akceptuje”). Akceptacja dotyczy ograniczonego pomiaru żądań stron wejściowych wersji rodzinnej w opisanym zakresie. Nie stanowi niezależnego potwierdzenia indywidualnych warunków konta Cloudflare, transferów ani pełnej zgodności prawnej. Warunki i zabezpieczenia z pkt 3–5 pozostają obowiązujące. Aktywacja wymaga zmiany BASIC_TRAFFIC_ENABLED na yes po potwierdzeniu warunków konta przez administratora.

## Źródła
- RODO, art. 5, 6, 12–13, 21, 25, 28, 35, rozdział V: https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=PL
- PKE art. 399: https://lexlege.pb.pl/prawo-komunikacji-elektronicznej/art-399
- EROD 2/2023, wersja 2.0: https://www.edpb.europa.eu/documents/guideline/guidelines-22023-on-technical-scope-of-art-53-of-eprivacy-directive_pl
- Cloudflare DPA: https://www.cloudflare.com/cloudflare-customer-dpa/
- D1 data location: https://developers.cloudflare.com/d1/configuration/data-location/
- D1 Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- UODO, ocena skutków: https://uodo.gov.pl/pl/598/3617
