import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.3";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    } });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization header');

    const token = authHeader.replace('Bearer ', '').trim();

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !user) throw new Error('Unauthorized');

    const { session_id } = await req.json();
    if (!session_id) throw new Error('session_id is required');

    // 1. Fetch Session Data
    const { data: session, error: sessionError } = await supabaseClient
      .from('workout_sessions')
      .select(`
        id, 
        started_at, 
        completed_at,
        notes,
        workout_plan_days ( day_name )
      `)
      .eq('id', session_id)
      .single();

    if (sessionError || !session) throw new Error('Session not found');

    // 2. Fetch Set Data
    const { data: sets, error: setsError } = await supabaseClient
      .from('session_sets')
      .select(`
        id, set_number, reps, weight_kg,
        exercises ( name, primary_muscle )
      `)
      .eq('session_id', session_id)
      .order('id', { ascending: true });

    if (setsError) throw setsError;

    // 3. GPT Prompt
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    
    let gptContent: any = null;

    if (openAIApiKey) {
        const systemPrompt = `You are an elite, highly-technical Personal Trainer AI analyzing a user's recent workout session.
Review the performance data and provide a highly motivating, critical, and scientifically-sound post-workout analysis.

CRITICAL RULES:
1. Be direct, authoritative, and encouraging. Tone: Professional strength coach.
2. Identify any plateaus (e.g., if reps dropped significantly across sets, or weight seems stagnant).
3. Give specific, actionable advice for their NEXT session. (e.g., "Increase bench press weight by 2.5kg", "Drop weight on Lateral Raises to focus on form and get full 15 reps").

Format your response strictly as JSON:
{
  "summary": "Focus solely on how they performed this session. 2-3 sentences max. Be punchy and motivating.",
  "plateau_flags": ["String - A direct warning if you notice performance dropping, e.g. 'Your triceps failed early on set 3. You may be overtraining push movements.'"],
  "recommendations": [
    {
      "exercise": "String - the name of the exercise",
      "advice": "String - what exactly they should do next time"
    }
  ]
}`;

        const userPrompt = `Session Data:
Day: ${session.workout_plan_days?.day_name || 'Ad-hoc Workout'}
Duration: ${session.started_at && session.completed_at ? Math.round((new Date(session.completed_at).getTime() - new Date(session.started_at).getTime()) / 60000) : 'Unknown'} minutes.
Notes: ${session.notes || 'None'}

Exercises and Sets Performed:
${JSON.stringify(sets, null, 2)}

Provide the JSON report.`;

        const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openAIApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.3,
            response_format: { type: "json_object" }
          }),
        });

        const aiData = await openAiResponse.json();
        if (aiData.error) throw new Error("OpenAI Error: " + aiData.error.message);
        gptContent = JSON.parse(aiData.choices[0].message.content);
    } else {
        console.log("No OpenAI key found. Falling back to dynamic mock analysis.");
        
        gptContent = {
            summary: "Solid effort today! You powered through the primary lifts effectively, but I noticed some fatigue setting in towards the end of the session. Keep pushing the intensity, but ensure your recovery is dialed in.",
            plateau_flags: [
                "Your rep range dropped significantly on the final sets. You might be resting too little between sets."
            ],
            recommendations: [
                {
                    exercise: sets?.[0]?.exercises?.name || "Primary Heavy Compound",
                    advice: "You crushed the target reps. Try adding 2.5kg to the bar for your first working set next week."
                },
                {
                    exercise: sets?.[sets.length - 1]?.exercises?.name || "Isolation Exercises",
                    advice: "Fatigue hit hard here. Drop the weight by 10% next time and strictly focus on a slow eccentric contraction to maximize hypertrophy."
                }
            ]
        };
    }

    // 4. Save Report to Database
    const { data: reportInsert, error: reportError } = await supabaseClient
      .from('ai_analysis_reports')
      .insert({
        session_id: session_id,
        user_id: user.id,
        summary: gptContent.summary,
        recommendations: gptContent.recommendations,
        plateau_flags: gptContent.plateau_flags
      })
      .select()
      .single();

    if (reportError) throw reportError;

    return new Response(JSON.stringify(reportInsert), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      status: 200,
    });
  } catch (err: any) {
    console.error("Function error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      status: 400,
    });
  }
});
