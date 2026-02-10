templates=(
  "astro"
  "nextjs"
  "expo"
  "vite"
  "bun-debug"
  "bun-volume-optimization"
)
for template in "${templates[@]}"; do
  cd $template && bl deploy -y && cd ..
done