import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase';

type Report = {
  summary: string;
  recommendations: { exercise?: string; advice: string }[];
  plateau_flags?: string[];
};

export default function AnalysisReportScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    fetchReport();
  }, [sessionId]);

  const fetchReport = async () => {
    if (!sessionId) return;
    setLoading(true);
    const { data } = await supabase
      .from('ai_analysis_reports')
      .select('*')
      .eq('session_id', sessionId)
      .single();

    if (data) {
      setReport(data as any);
    }
    setLoading(false);
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/analyze_workout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ session_id: sessionId })
      });
      
      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData.error || 'Failed to analyze');
      }
      
      setReport(responseData as any);
    } catch (e: any) {
      console.error(e);
      alert(e.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="flex-row items-center justify-between mt-2 mb-6">
        <Text className="text-white text-2xl font-bold">PT Report</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-zinc-500 font-bold">Close</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#34d399" />
        </View>
      ) : report ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="bg-emerald-400/10 rounded-3xl p-6 border border-emerald-400/20 mb-6">
            <Text className="text-emerald-400 font-bold mb-2 tracking-widest text-xs">SUMMARY</Text>
            <Text className="text-white text-lg font-medium leading-relaxed">{report.summary}</Text>
          </View>

          {report.plateau_flags && report.plateau_flags.length > 0 && (
            <View className="bg-red-500/10 rounded-3xl p-6 border border-red-500/20 mb-6">
              <Text className="text-red-400 font-bold mb-4 tracking-widest text-xs">PLATEAU WARNINGS</Text>
              {report.plateau_flags.map((flag, idx) => (
                <View key={idx} className="flex-row items-start mb-2">
                  <Text className="text-red-400 font-bold mr-2">•</Text>
                  <Text className="text-white flex-1">{flag}</Text>
                </View>
              ))}
            </View>
          )}

          <View className="mb-8">
            <Text className="text-zinc-400 font-bold mb-4 tracking-widest text-xs ml-2">RECOMMENDATIONS FOR NEXT TIME</Text>
            <View className="gap-y-3">
              {report.recommendations.map((rec, idx) => (
                <View key={idx} className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
                  {rec.exercise && <Text className="text-emerald-400 font-bold mb-1">{rec.exercise}</Text>}
                  <Text className="text-white leading-relaxed">{rec.advice}</Text>
                </View>
              ))}
            </View>
          </View>
          <View className="h-24" />
        </ScrollView>
      ) : (
        <View className="flex-1 justify-center items-center px-6">
          <View className="h-24 w-24 rounded-full bg-zinc-900 items-center justify-center mb-6 border border-zinc-800">
            <Text className="text-4xl">🤖</Text>
          </View>
          <Text className="text-white text-xl font-bold mb-2 text-center">No Analysis Yet</Text>
          <Text className="text-zinc-400 text-center mb-10 leading-relaxed">Let Spotter's AI analyze your set data, rep consistency, and progression to give you actionable advice for your next session.</Text>
          
          <TouchableOpacity 
            className="bg-emerald-400 py-4 px-8 rounded-full items-center w-full"
            onPress={handleAnalyze}
            disabled={analyzing}
          >
            <Text className="text-zinc-950 text-lg font-bold">
              {analyzing ? 'Analyzing...' : 'Generate PT Report'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
