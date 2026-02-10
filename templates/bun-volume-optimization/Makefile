build:
	docker build --platform=linux/amd64 -t blaxel-sandbox-claude-code .

run:
	docker rm -f astro-sandbox-dev || true
	docker run --platform=linux/amd64 \
		-p 8080:8080 -p 3000:3000 -p 7681:7681 \
		-v $(PWD)/app:/app \
		-v /app/node_modules \
		--name astro-sandbox-dev \
		-e NODE_ENV=development \
		-e CHOKIDAR_USEPOLLING=true \
		blaxel-sandbox-claude-code
