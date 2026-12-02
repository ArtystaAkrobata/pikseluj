# Pikseluj Admin

Kod panelu i modułu pomiaru jest przygotowany, ale **nie jest jeszcze wdrożony ani podłączony do aplikacji**. Nie zmieniono istniejącego index.html ani manifestu. Sam GitHub Pages nie uruchamia kodu Worker.

## Uruchomienie z telefonu w Cloudflare

1. Wejdź na https://dash.cloudflare.com/ i otwórz Workers & Pages.
2. Utwórz bazę D1 o nazwie pikseluj-stats (Storage & databases → D1 SQL database). W konsoli SQL bazy wklej i wykonaj zawartość pliku schema.sql.
3. W Workers & Pages utwórz Worker o nazwie pikseluj-admin (Start with Hello World). W edytorze kodu zastąp przykładowy worker.js zawartością admin/worker.js i zapisz/wdróż.
4. W ustawieniach Workera dodaj D1 database binding o nazwie DB i wskaż pikseluj-stats. W Settings → Variables and Secrets dodaj sekret ADMIN_PASSWORD: wygenerowane losowe hasło ASCII o długości minimum 24 znaków. Nie wpisuj hasła do GitHuba ani do czatu. Panel nie działa bez hasła.
5. Otwórz adres workers.dev widoczny na stronie Workera. Login: admin. Hasło: z kroku 4. Panel powinien pokazać zerowe liczniki. Sprawdź również w prywatnej karcie, że bez hasła nie widać danych.
6. Wyłącz zapisywanie logów żądań w Worker Observability, jeśli nie są potrzebne; sprawdź ustawienia ochrony przed nadużyciami i dostępu. Rozważ Cloudflare Access / limit żądań na endpoint /event. Publiczne zdarzenia mogą być sztucznie zawyżane, jeśli nie zastosujesz dodatkowych zabezpieczeń. Danych technicznych przetwarzanych przez dostawcę hostingu nie należy mylić z zawartością naszej tabeli.

## Włączenie pomiaru (kolejna zmiana w aplikacji)

- Przekaż sam publiczny adres Workera (bez sekretów).
- W ustawieniach Workera opcjonalnie ustaw zmienną APP_ORIGINS jako obiekt JSON mapujący dokładne originy HTTPS na family lub commercial. Domyślna wartość: {"https://artystaakrobata.github.io":"family"}. Dwa wydania muszą mieć różne originy, aby przypisanie było wiarygodne. Inne strony na tym samym originie nie są osobno rozróżniane.
- Dodaj skrypt admin/telemetry.js do aplikacji z atrybutem data-endpoint ustawionym na publiczny adres Workera + /event. Przed aktywacją dodaj jasne informacje dla rodzica i możliwość dobrowolnego włączenia oraz wyłączenia statystyk; bez zgody nie wywołuj PikselujStats.enable(). Obecnie skrypt jest niepodłączony i domyślnie niczego nie wysyła.
- Wywołania PikselujStats.event("drawing") tylko po ukończeniu rysunku; pozostałe: map, collection, magic, minigame przy wejściu w daną funkcję. Nie wysyłaj imion, identyfikatorów rysunków, zdjęć, lokalizacji ani innych danych dziecka.
- Nowe kody QR mogą kierować na adres aplikacji z parametrem ?src=qr. Wcześniejsze kody bez parametru będą widoczne wyłącznie jako zwykłe otwarcia.
- Testy odbiorcze: sprawdź brak żądań przed zgodą, jedno otwarcie po aktywacji, brak wysyłki po wyłączeniu, wzrost odpowiedniego licznika w panelu, odrzucanie niepoprawnego zdarzenia i originu, działanie aplikacji przy braku internetu lub awarii Workera.

## Co mierzymy

Wyłącznie liczniki dzień / wersja / rodzaj zdarzenia, bez identyfikatorów urządzeń. Nie da się na tej podstawie wyliczyć unikalnych osób ani liczby aktywnych użytkowników. Wykryte instalacje (appinstalled) nie obejmują wszystkich przeglądarek, uruchomienia z ikony są osobnym licznikiem, a dane offline nie są odzyskiwane. Nie sumować uruchomień z instalacjami. Zliczanie rozpoczyna się dopiero po wdrożeniu i aktywacji. Statystyki nie są potrzebne do gry.

Dokumentacja Cloudflare: https://developers.cloudflare.com/d1/get-started/ oraz https://developers.cloudflare.com/workers/configuration/secrets/.
