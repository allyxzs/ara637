.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara637 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara637 demo

grafico:
	./bin/ara637 grafico > assets/grafico.svg

serve:
	./bin/ara637 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara637 grafico > /tmp/ara637-grafico-check.svg
	diff assets/grafico.svg /tmp/ara637-grafico-check.svg
	./bin/ara637 demo > /dev/null
	./bin/ara637 ata exemplo/reuniao-exemplo.json > /dev/null
	./bin/ara637 ata exemplo/transcricao-exemplo.txt --markdown > /dev/null

clean:
	rm -rf node_modules dist
