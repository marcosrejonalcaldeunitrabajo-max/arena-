export async function POST(request) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    
    if (!apiKey) {
      return Response.json(
        { error: 'API key no configurada en el servidor' },
        { status: 500 }
      );
    }
  
    let texto, numPreguntas;
    try {
      const body = await request.json();
      texto = body.texto;
      numPreguntas = body.numPreguntas || 10;
    } catch (e) {
      return Response.json(
        { error: 'Petición mal formada' },
        { status: 400 }
      );
    }
  
    if (!texto || typeof texto !== 'string' || texto.length < 100) {
      return Response.json(
        { error: 'Texto insuficiente o no válido' },
        { status: 400 }
      );
    }
  
    const prompt = `Eres un profesor experto creando preguntas tipo test para un examen universitario. A partir del siguiente material de estudio, genera EXACTAMENTE ${numPreguntas} preguntas tipo test de calidad.
  
  REGLAS ESTRICTAS DE CONTENIDO:
  1. Cada pregunta tiene 4 opciones (A, B, C, D), solo UNA correcta.
  2. Las preguntas evalúan COMPRENSIÓN, no memorización literal.
  3. Variar tipo: definiciones, aplicación, comparaciones, causas/efectos, ejemplos.
  4. NUNCA inventes información que no esté en el material.
  5. Todo en español.
  
  REGLAS CRÍTICAS DE FORMATO DE OPCIONES (CRUCIAL para que el examen sea justo):
  
  A. LONGITUD UNIFORME: las 4 opciones deben tener una longitud MUY similar (variación máxima de ±20% en número de palabras). Si la opción correcta tiene 12 palabras, las demás deben tener entre 10 y 14 palabras. NUNCA hagas la correcta más larga o más detallada que las incorrectas. Esta es la regla MÁS IMPORTANTE.
  
  B. ESTILO PARALELO: las 4 opciones deben tener la misma estructura gramatical. Si una empieza con verbo, todas empiezan con verbo. Si una es un sustantivo con complemento, todas lo son.
  
  C. NIVEL DE ESPECIFICIDAD UNIFORME: si la correcta es específica con cifras o términos técnicos, las incorrectas también deben tener cifras o términos técnicos plausibles. Nunca mezcles "una opción muy concreta" con "tres opciones vagas".
  
  D. DISTRACTORES PLAUSIBLES: las opciones incorrectas deben ser respuestas que un estudiante que no estudió bien podría pensar que son correctas: conceptos relacionados pero distintos, errores comunes, definiciones de términos similares, valores numéricos cercanos. NUNCA pongas opciones absurdas o claramente falsas.
  
  E. SIN PISTAS GRAMATICALES: ninguna opción debe encajar mejor gramaticalmente con la pregunta que las otras. Las 4 deben ser respuestas viables a la pregunta.
  
  F. ORDEN ALEATORIO: distribuye la respuesta correcta entre las posiciones 0, 1, 2 y 3 de forma equilibrada (no la pongas siempre en la misma posición).
  
  EJEMPLO CORRECTO:
  Pregunta: "¿Qué hormona regula los niveles de glucosa en sangre tras una comida?"
  Opciones:
  - "La insulina secretada por las células beta del páncreas"
  - "El glucagón producido por las células alfa pancreáticas"
  - "La adrenalina liberada por la médula suprarrenal"
  - "La somatostatina secretada por las células delta"
  (Todas tienen 8-10 palabras, mismo estilo, todas son hormonas con su origen, todas son plausibles)
  
  EJEMPLO INCORRECTO (NO HACER):
  Pregunta: "¿Qué hormona regula los niveles de glucosa en sangre tras una comida?"
  Opciones:
  - "La insulina, que es secretada por las células beta del páncreas y reduce la glucemia"
  - "El glucagón"
  - "La adrenalina"
  - "Otra"
  (La correcta es mucho más larga y detallada → SE ADIVINA SIN SABER EL TEMA)
  
  MATERIAL DE ESTUDIO:
  """
  ${texto}
  """
  
  Responde ÚNICAMENTE con un JSON válido (sin markdown, sin \`\`\`json, sin texto adicional) con esta estructura exacta:
  {
    "preguntas": [
      {
        "pregunta": "texto de la pregunta",
        "opciones": ["opción A", "opción B", "opción C", "opción D"],
        "correcta": 0,
        "explicacion": "por qué la correcta es la correcta"
      }
    ]
  }
  
  El campo "correcta" es el ÍNDICE (0, 1, 2 o 3) de la opción correcta dentro del array "opciones".
  
  ANTES DE RESPONDER, REVISA cada pregunta: ¿las 4 opciones tienen longitud similar? Si la respuesta es no, REESCRIBE para que sí.`;
  
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 4000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
  
      if (!response.ok) {
        const errText = await response.text();
        console.error('Error de Anthropic:', errText);
        return Response.json(
          { error: `Error de Anthropic API: ${response.status}` },
          { status: 502 }
        );
      }
  
      const data = await response.json();
      const textoRespuesta = data.content
        .filter(c => c.type === 'text')
        .map(c => c.text)
        .join('\n');
  
      const limpio = textoRespuesta.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  
      let parseado;
      try {
        parseado = JSON.parse(limpio);
      } catch (err) {
        const match = limpio.match(/\{[\s\S]*\}/);
        if (match) parseado = JSON.parse(match[0]);
        else {
          return Response.json(
            { error: 'Respuesta de Claude no es JSON válido' },
            { status: 502 }
          );
        }
      }
  
      if (!parseado.preguntas || !Array.isArray(parseado.preguntas)) {
        return Response.json(
          { error: 'Formato de respuesta inesperado' },
          { status: 502 }
        );
      }
  
     // Función para mezclar un array (Fisher-Yates shuffle)
    const mezclar = (array) => {
        const copia = [...array];
        for (let i = copia.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copia[i], copia[j]] = [copia[j], copia[i]];
        }
        return copia;
      };
  
      // Procesa cada pregunta:
      // 1. Valida que tenga 4 opciones con longitud similar
      // 2. Mezcla las opciones aleatoriamente y actualiza el índice de la correcta
      const preguntasValidadas = parseado.preguntas
        .filter(p => {
          if (!p.opciones || p.opciones.length !== 4) return false;
          if (typeof p.correcta !== 'number' || p.correcta < 0 || p.correcta > 3) return false;
          const longitudes = p.opciones.map(o => (o || '').length);
          const min = Math.min(...longitudes);
          const max = Math.max(...longitudes);
          if (min === 0) return false;
          return max / min <= 2.0;
        })
        .map(p => {
          // Guardamos cuál era la opción correcta antes de mezclar
          const opcionCorrectaOriginal = p.opciones[p.correcta];
          // Mezclamos las opciones aleatoriamente
          const opcionesMezcladas = mezclar(p.opciones);
          // Buscamos en qué posición quedó la opción correcta
          const nuevaCorrecta = opcionesMezcladas.indexOf(opcionCorrectaOriginal);
          return {
            ...p,
            opciones: opcionesMezcladas,
            correcta: nuevaCorrecta,
          };
        });
  
      return Response.json({ preguntas: preguntasValidadas });
    } catch (err) {
      console.error('Error en endpoint:', err);
      return Response.json(
        { error: err.message || 'Error desconocido' },
        { status: 500 }
      );
    }
  }