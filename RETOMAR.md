# Cómo retomar Arena

## Estado del proyecto

Última sesión: [9/05/2026]
Arena está **funcionando en local** con generación de preguntas IA.
- Modelo: Claude Haiku 4.5 (claude-haiku-4-5-20251001)
- Coste promedio: ~$0.10 por material gordo
- Velocidad: ~30-60s por material con paralelización en lotes de 5

## Funcionalidades implementadas

- Subida de PDF/TXT/MD
- Extracción de texto con PDF.js
- Generación de preguntas con Claude API (endpoint propio en /api/generar-preguntas)
- Reglas anti-sesgo: longitud uniforme + posición aleatoria de la correcta
- Modos: Clásico, Contrarreloj, Competitivo, Repaso de fallos, Duelo, Reto de grupo
- Grupos con bots simulados
- Sistema XP, niveles, logros, racha diaria
- Persistencia con localStorage (clave: arena_quiz_data_v4)

## Para retomar el desarrollo

1. Abrir Cursor
2. File → Open Folder → C:\proyectos\arena
3. Abrir terminal con Ctrl+ñ
4. Ejecutar: npm run dev
5. Abrir http://localhost:3000

## Para que funcione necesitas

- API key válida en .env.local (formato: ANTHROPIC_API_KEY=sk-ant-...)
- Saldo en console.anthropic.com
- Conexión a internet

## Próximos pasos pendientes (cuando vuelva)

1. **Desplegar en Vercel** (a medias, ya estaba configurando Git)
   - Pendiente: git config con nombre y email
   - Pendiente: git add + git commit
   - Pendiente: crear repo en GitHub y push
   - Pendiente: conectar GitHub con Vercel
   - Pendiente: configurar variable ANTHROPIC_API_KEY en Vercel
2. **Convertir a PWA** para que se pueda instalar en móvil
3. **Pasar a 5-10 amigos** para validar
4. **Si engancha**: backend con Supabase para grupos reales

## Decisiones tomadas

- Modelo Haiku para fase gratis, Sonnet 4.6 para futuro plan Pro
- Sin login todavía (todo en localStorage)
- Lotes de 5 bloques en paralelo (TAMANO_LOTE en page.js)
- Plan freemium futuro (no todo gratis)

## Archivos clave

- app/page.js → toda la app
- app/api/generar-preguntas/route.js → endpoint que llama a Claude
- .env.local → API key (NO subir a GitHub)
- app/globals.css → estilos base con Tailwind