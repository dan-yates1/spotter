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
    
    if (userError || !user) {
        console.error("Auth error:", userError);
        throw new Error('Unauthorized');
    }

    // 1. Fetch Profile
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('experience_level, goals, equipment_access, days_per_week, injuries')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) throw new Error('Profile not found: ' + profileError?.message);

    // 2. Fetch available exercises so GPT uses valid IDs
    const { data: exercises } = await supabaseClient
      .from('exercises')
      .select('id, name, category, primary_muscle, equipment_required');

    // 3. GPT Prompt
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    
    let gptContent: any = null;

    if (openAIApiKey) {
        const systemPrompt = `You are Spotter, an elite-level AI strength and conditioning coach building a state-of-the-art training regimen.
Create a highly optimized, comprehensive workout plan based explicitly on the user's provided profile, goals, and experience level.

CRITICAL SPLIT RULES based on the latest exercise science:
1. Select the appropriate split based on the user's days per week and goals. You MUST use one of the following splits:
   - 2-3 Days/Week OR "Beginner" -> FULL BODY SPLIT: Prioritize compound exercises that hit all major muscle groups each session. (e.g. Full Body A, Full Body B).
   - 3 or 6 Days/Week OR "Intermediate" -> PUSH / PULL / LEGS (PPL) SPLIT: Push (Chest, Shoulders, Triceps), Pull (Back, Biceps), Legs (Quads, Hamstrings, Glutes, Calves).
   - 4 Days/Week OR "Strength gains" Goal -> UPPER / LOWER SPLIT: Upper vs Lower days.
   - 5 Days/Week OR "Hypertrophy/Muscle Gain" Goal -> BODY PART SPLIT (Bro Split): Give each muscle group dedicated focus (e.g., Chest/Bis, Quads/Glutes, Back/Tris, Shoulders).

CRITICAL RULES FOR WORKOUT CONSTRUCTION:
1. Volume & Structure: A standard, effective workout day MUST contain EXACTLY 5 to 7 exercises. 
   - Start with heavy, primary compound barbell/dumbbell movements (e.g., Squat, Bench, Deadlift, Overhead Press) for 3-5 sets of lower reps (e.g., 5-8 reps) to build strength.
   - Move to secondary compound accessory movements for 3-4 sets of moderate reps (e.g., 8-12 reps) to build muscle and support the primary lifts.
   - Finish with isolation or machine exercises for 3-4 sets of higher reps (e.g., 12-15+ reps) for maximum metabolic stress and hypertrophy.
2. Progression & Flow: Do NOT pack a single workout with contradictory or redundant movements. Balance pushing, pulling, and hinging variations appropriately based on the selected split.
3. Constraints: You MUST filter your exercise selection strictly based on the "Equipment Access" and "Injuries" provided in the User Profile.

Choose exercises EXACTLY from the provided "Available Exercises" JSON array using ONLY their "id". Do NOT invent new exercises. 
Distribute the workouts perfectly across the requested "Days Per Week" to ensure adequate volume without overtraining.

Format your response purely as JSON matching this schema exactly:
{
  "plan_name": "String - A highly motivating, catchy name for this routine based on their specific split (e.g. 'Ultimate 4-Day Upper/Lower Strength Block', 'PPL Hypertrophy Protocol')",
  "days": [
    {
      "day_name": "String - e.g. 'Push Day (Chest, Shoulders, Triceps)', 'Lower Body Power', 'Full Body Workout A'",
      "exercises": [
        {
          "exercise_id": "string - must match an id from the Available Exercises list exactly",
          "target_sets": number,
          "target_reps": "string - e.g. '8-12'"
        }
      ]
    }
  ]
}`;

        const userPrompt = `User Profile:
Experience: ${profile.experience_level || 'Unknown'}
Goals: ${JSON.stringify(profile.goals || {})}
Days Per Week: ${profile.days_per_week || 3}
Equipment: ${JSON.stringify(profile.equipment_access || {})}
Injuries: ${profile.injuries || 'None'}

Available Exercises (use ONLY these IDs):
${JSON.stringify(exercises)}

Analyze the profile deeply. Select the optimal SPLIT from the Critical Split Rules based on their ${profile.days_per_week} days/week and goals. Ensure EVERY day has 5 to 7 exercises. Provide the JSON plan.`;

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
            temperature: 0.5,
            response_format: { type: "json_object" }
          }),
        });

        const aiData = await openAiResponse.json();
        if (aiData.error) throw new Error("OpenAI Error: " + aiData.error.message);
        gptContent = JSON.parse(aiData.choices[0].message.content);
    } else {
        // Fallback Dynamic Plan if OpenAI Key is absent
        console.log("No OpenAI key found. Falling back to dynamic mock generation based on goals.");
        
        // Grab some exercise IDs dynamically
        const chest = exercises?.find((e: any) => e.name.toLowerCase().includes('bench press'))?.id || exercises?.[0]?.id;
        const shoulders = exercises?.find((e: any) => e.name.toLowerCase().includes('overhead press'))?.id || exercises?.[1]?.id;
        const triceps = exercises?.find((e: any) => e.name.toLowerCase().includes('extension'))?.id || exercises?.[2]?.id;
        const chestFly = exercises?.find((e: any) => e.name.toLowerCase().includes('fly'))?.id || exercises?.[3]?.id;
        const latraise = exercises?.find((e: any) => e.name.toLowerCase().includes('lateral'))?.id || exercises?.[4]?.id;
        
        const back = exercises?.find((e: any) => e.name.toLowerCase().includes('pulling') || e.name.toLowerCase().includes('row'))?.id || exercises?.[5]?.id;
        const latpulldown = exercises?.find((e: any) => e.name.toLowerCase().includes('pulldown'))?.id || exercises?.[6]?.id;
        const biceps = exercises?.find((e: any) => e.name.toLowerCase().includes('curl'))?.id || exercises?.[7]?.id;
        const hammercurl = exercises?.find((e: any) => e.name.toLowerCase().includes('hammer curl'))?.id || exercises?.[8]?.id;
        const facepull = exercises?.find((e: any) => e.name.toLowerCase().includes('face pull'))?.id || exercises?.[9]?.id;

        const squat = exercises?.find((e: any) => e.name.toLowerCase().includes('squat'))?.id || exercises?.[10]?.id;
        const legpress = exercises?.find((e: any) => e.name.toLowerCase().includes('leg press'))?.id || exercises?.[11]?.id;
        const lunges = exercises?.find((e: any) => e.name.toLowerCase().includes('lunge'))?.id || exercises?.[12]?.id;
        const legext = exercises?.find((e: any) => e.name.toLowerCase().includes('leg extension'))?.id || exercises?.[13]?.id;
        const calves = exercises?.find((e: any) => e.name.toLowerCase().includes('calf'))?.id || exercises?.[14]?.id;

        gptContent = {
            plan_name: `Spotter Elite ${profile.experience_level} ${profile.goals?.[0] || 'Hypertrophy'} Protocol`,
            days: [
                {
                    day_name: 'Push Day (Chest, Shoulders, Triceps)',
                    exercises: [
                        { exercise_id: chest, target_sets: 4, target_reps: '5-8' },
                        { exercise_id: shoulders, target_sets: 3, target_reps: '8-10' },
                        { exercise_id: chestFly, target_sets: 3, target_reps: '10-15' },
                        { exercise_id: latraise, target_sets: 4, target_reps: '12-15' },
                        { exercise_id: triceps, target_sets: 3, target_reps: '10-15' }
                    ]
                },
                {
                    day_name: 'Pull Day (Back, Biceps, Rear Delts)',
                    exercises: [
                        { exercise_id: back, target_sets: 4, target_reps: '6-8' },
                        { exercise_id: latpulldown, target_sets: 3, target_reps: '10-12' },
                        { exercise_id: facepull, target_sets: 3, target_reps: '12-15' },
                        { exercise_id: biceps, target_sets: 3, target_reps: '10-12' },
                        { exercise_id: hammercurl, target_sets: 3, target_reps: '12-15' }
                    ]
                },
                {
                    day_name: 'Leg Day (Quads, Hammies, Calves)',
                    exercises: [
                        { exercise_id: squat, target_sets: 4, target_reps: '5-8' },
                        { exercise_id: legpress, target_sets: 3, target_reps: '10-12' },
                        { exercise_id: lunges, target_sets: 3, target_reps: '10-12' },
                        { exercise_id: legext, target_sets: 3, target_reps: '12-15' },
                        { exercise_id: calves, target_sets: 4, target_reps: '15-20' }
                    ]
                }
            ]
        };
        
        // Only return the requested amount of days
        const limitDays = profile.days_per_week || 3;
        while(gptContent.days.length < limitDays) {
            gptContent.days.push({
                day_name: `Bonus Conditioning Day ${gptContent.days.length + 1}`,
                exercises: gptContent.days[0].exercises
            });
        }
        gptContent.days = gptContent.days.slice(0, limitDays);
    }

    // 4. Save Plan to Database
    const { data: planInsert, error: planError } = await supabaseClient
      .from('workout_plans')
      .insert({
        user_id: user.id,
        name: gptContent.plan_name,
        source: openAIApiKey ? 'ai_generated' : 'ai_mocked',
        days_per_week: profile.days_per_week
      })
      .select()
      .single();

    if (planError) throw planError;

    const daysToInsert = gptContent.days.map((day: any) => ({
      plan_id: planInsert.id,
      day_name: day.day_name,
      exercises: day.exercises
    }));

    const { error: daysError } = await supabaseClient
      .from('workout_plan_days')
      .insert(daysToInsert);

    if (daysError) throw daysError;

    return new Response(JSON.stringify({ success: true, plan: planInsert }), {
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
