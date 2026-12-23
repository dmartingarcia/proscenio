DECK ?= ./example
PORT ?= 4321
export DECK PORT

# Si existe .certs/ca.pem (ver "make certs") se usa al construir la imagen.
ifneq (,$(wildcard .certs/ca.pem))
NPM_CA ?= ./.certs/ca.pem
export NPM_CA
endif

.PHONY: check check-deck pdf certs catalogo help build up down logs build-deck test shell clean nueva capturas

help: ## Muestra esta ayuda
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-11s %s\n", $$1, $$2}'

build: ## Construye la imagen Docker
	docker compose build

up: build ## Levanta el servidor en http://localhost:$(PORT) (segundo plano)
	docker compose up -d
	@echo "Público:     http://localhost:$(PORT)/"
	@echo "Presentador: http://localhost:$(PORT)/?presentador"

catalogo: ## Levanta el catálogo de ejemplos (cada diapositiva enseña su YAML)
	$(MAKE) up DECK=./catalogo

pdf: ## Exporta $(DECK) a PDF en $(DECK)/dist/deck.pdf
	docker compose --profile pdf build pdf
	docker compose --profile pdf run --rm --no-deps pdf

check: ## Comprueba en un navegador el ejemplo, el catálogo, la plantilla y la prueba de estrés
	docker compose --profile pdf build pdf
	docker compose --profile pdf run --rm --no-deps -v /deck --entrypoint node pdf scripts/comprobar.mjs

check-deck: ## Comprueba tu charla: make check-deck DECK=../mi-charla
	docker compose --profile pdf build pdf
	docker compose --profile pdf run --rm --no-deps pdf check /deck

certs: ## (macOS, red con proxy TLS) exporta los certificados del sistema a .certs/ca.pem
	mkdir -p .certs
	security find-certificate -a -p /Library/Keychains/System.keychain > .certs/ca.pem

down: ## Para y elimina el contenedor
	docker compose down

logs: ## Sigue los logs del servidor
	docker compose logs -f

build-deck: build ## Genera $(DECK)/dist estático
	docker compose run --rm --no-deps proscenio build /deck

test: build ## Ejecuta los tests dentro del contenedor
	docker compose run --rm --no-deps --entrypoint npm proscenio test

shell: build ## Shell dentro del contenedor
	docker compose run --rm --no-deps --entrypoint sh proscenio

nueva: build ## Crea una charla nueva en $(DECK) (carpeta vacía) desde la plantilla
	mkdir -p $(DECK)
	docker compose run --rm --no-deps proscenio init /deck

capturas: ## Regenera docs/galeria y docs/temas (necesita Node y Chrome)
	node scripts/capturas.mjs

clean: down ## Elimina contenedor, imagen y dist generado
	-docker rmi proscenio proscenio-navegador
	rm -rf $(DECK)/dist
