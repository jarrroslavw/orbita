# Orbita

Интерактивный атлас химии на русском языке. Интерфейс, WebGL-сцены, таблица и локальная подборка работают без ключей API. Исходники статического сайта находятся в dist. Эту папку нужно сохранять в Git.

## Локальный запуск

Из корня репозитория выполните

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Откройте [главную](http://127.0.0.1:8000/) или [практикум](http://127.0.0.1:8000/#h2). Открытие index.html с диска мешает загрузке модулей и данных.

## Проверки

Для проверки без сети нужны Python 3.10+ и Node.js 20+. В GitHub Actions этот шаг запланирован для push и pull request. Для дополнительного теста интерфейса установите Playwright и Chromium.

```sh
python scripts/check.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Переменная CHROMIUM позволяет выбрать установленный исполняемый файл. В браузерном тесте используется программный WebGL.

## Перенос в приватный GitHub

В полном пакете Orbita-full.bundle есть ветка main со всей историей. Если вы получили пакет, восстановите проект в новую папку. Удалённый адрес origin после клонирования указывает на локальный пакет.

```sh
git clone -b main Orbita-full.bundle orbita
cd orbita
git fsck --full
python scripts/check.py
```

Для первого переноса авторизуйтесь в GitHub CLI через браузер и проверьте активный аккаунт. В рабочей копии с исходным адресом Sites оставьте origin без изменений. Команда создаёт новый приватный репозиторий текущего аккаунта, добавляет отдельный адрес github и отправляет коммиты. Для организации укажите OWNER/orbita вместо orbita.

```sh
gh auth login --web
gh auth status
gh repo create orbita --private --source=. --remote=github --push
git fetch github
git branch --set-upstream-to=github/main main
git rev-parse HEAD github/main
```

Последние две строки вывода должны совпасть. Для существующего репозитория сначала проверьте приватность, владельца и историю. Не перезаписывайте чужую ветку. Приглашайте участников по их GitHub-логинам. Для совместной работы создавайте отдельные ветки и проверяйте изменения через pull request.

## Публикация

[Публичная Orbita](https://jarrroslavw.github.io/orbita-site/) обновляется из main приватного репозитория jarrroslavw/orbita. Проверяйте [запуски Actions](https://github.com/jarrroslavw/orbita/actions) и затем [сборки Pages](https://github.com/jarrroslavw/orbita-site/actions). Для pull request запускаются только проверки.

После успешной проверки GitHub Actions синхронизирует dist с корнем публичного jarrroslavw/orbita-site. Папка dist доступна любому посетителю. Не размещайте там приватные данные или ключи. Все остальные файлы остаются в исходном репозитории. Ключ ORBITA_PAGES_KEY хранится в Actions Secrets и даёт доступ на запись только в репозиторий публикации. Не редактируйте его файлы вручную, следующая синхронизация заменит их.

Если содержимое dist не изменилось, повторная публикация пропускается. Для повторного запуска используйте Run workflow на main. Для отката отмените проблемный коммит через git revert в исходном репозитории и отправьте результат в main.

Прежняя привязка Sites сохранена в .openai/hosting.json. Журнал и черновики привязаны к домену браузера. Переносите молекулы через MOL, записи журнала сохраните отдельно.

[Архитектура](ARCHITECTURE.md) · [Данные](DATABASE.md) · [Планы](ROADMAP.md) · [История](CHANGELOG.md)
