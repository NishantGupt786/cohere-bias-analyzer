"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, CheckCircle2, Copy, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { RateLimitIndicator } from "@/components/rate-limit-indicator"
import { Spinner } from "@/components/ui/spinner"

interface BiasedPhrase {
  phrase: string
  suggestion: string
}

interface AnalysisResult {
  biased_phrases: BiasedPhrase[]
  summary: string
}

interface RateLimitInfo {
  limit: number
  remaining: number
  resetTime: number
}

export default function Home() {
  const [text, setText] = useState("")
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [rewrittenText, setRewrittenText] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isRewriting, setIsRewriting] = useState(false)
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null)

  const updateRateLimit = (headers: Headers) => {
    const limit = Number.parseInt(headers.get("X-RateLimit-Limit") || "10")
    const remaining = Number.parseInt(headers.get("X-RateLimit-Remaining") || "10")
    const resetTime = Number.parseInt(headers.get("X-RateLimit-Reset") || "0")
    setRateLimit({ limit, remaining, resetTime })
  }

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast.error("No text provided", {
        description: "Please enter a job description to analyze.",
      })
      return
    }

    setIsAnalyzing(true)
    setAnalysisResult(null)
    setRewrittenText(null)

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      })

      updateRateLimit(response.headers)

      if (response.status === 429) {
        toast.error("Rate limit reached", {
          description: "You've reached the request limit. Please wait a bit before trying again.",
        })
        return
      }

      if (!response.ok) {
        throw new Error("Failed to analyze text")
      }

      const data = await response.json()
      setAnalysisResult(data)
    } catch (error) {
      toast.error("Analysis failed", {
        description: "Something went wrong. Please try again.",
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleRewrite = async () => {
    if (!text.trim()) {
      toast.error("No text provided", {
        description: "Please enter a job description to rewrite.",
      })
      return
    }

    setIsRewriting(true)
    setRewrittenText(null)
    setAnalysisResult(null)

    try {
      const response = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      })

      updateRateLimit(response.headers)

      if (response.status === 429) {
        toast.error("Rate limit reached", {
          description: "You've reached the request limit. Please wait a bit before trying again.",
        })
        return
      }

      if (!response.ok) {
        throw new Error("Failed to rewrite text")
      }

      const data = await response.json()
      setRewrittenText(data.rewritten)
    } catch (error) {
      toast.error("Rewrite failed", {
        description: "Something went wrong. Please try again.",
      })
    } finally {
      setIsRewriting(false)
    }
  }

  const handleCopy = async () => {
    if (rewrittenText) {
      await navigator.clipboard.writeText(rewrittenText)
      toast.success("Copied!", {
        description: "Rewritten text copied to clipboard.",
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/20 to-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <header className="text-center mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="inline-flex items-center gap-2 mb-4">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-5xl font-bold mb-4 text-balance bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent">
            Bias & Fairness Analyzer
          </h1>
          <p className="text-xl text-muted-foreground text-pretty">
            Make your job descriptions inclusive and welcoming.
          </p>
        </header>

        {/* Rate Limit Indicator */}
        {rateLimit && (
          <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
            <RateLimitIndicator rateLimit={rateLimit} />
          </div>
        )}

        {/* Main Input Section */}
        <Card className="mb-8 shadow-lg border-2 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
          <CardHeader>
            <CardTitle className="text-2xl">Job Description</CardTitle>
            <CardDescription>
              Paste your job description below to analyze for bias or rewrite it inclusively.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="e.g., We're looking for a rockstar developer who must be a digital native..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-[200px] text-base resize-none bg-muted/30 focus:bg-background transition-colors"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={handleAnalyze}
                disabled={isAnalyzing || isRewriting}
                className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 transition-all hover:scale-[1.02]"
              >
                {isAnalyzing ? (
                  <>
                    <Spinner className="mr-2" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <AlertCircle className="mr-2 h-5 w-5" />
                    Analyze Bias
                  </>
                )}
              </Button>
              <Button
                onClick={handleRewrite}
                disabled={isAnalyzing || isRewriting}
                className="flex-1 h-12 text-base font-semibold bg-secondary hover:bg-secondary/90 transition-all hover:scale-[1.02] text-black"
              >
                {isRewriting ? (
                  <>
                    <Spinner className="mr-2" />
                    Rewriting...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Rewrite Inclusively
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {analysisResult && (
          <Card className="mb-8 shadow-lg border-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2">
                <AlertCircle className="h-6 w-6 text-primary" />
                Analysis Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-accent rounded-lg">
                <p className="text-base leading-relaxed">{analysisResult.summary}</p>
              </div>

              {analysisResult.biased_phrases.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Detected Biased Phrases:</h3>
                  {analysisResult.biased_phrases.map((item, index) => (
                    <div
                      key={index}
                      className="p-4 bg-muted/50 rounded-lg space-y-2 border border-border hover:border-primary/50 transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                        <span className="font-bold text-destructive">{item.phrase}</span>
                      </div>
                      <div className="flex items-start gap-2 ml-7">
                        <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                        <span className="font-bold text-success">Suggestion: {item.suggestion}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Rewritten Text */}
        {rewrittenText && (
          <Card className="shadow-lg border-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2">
                <CheckCircle2 className="h-6 w-6 text-success" />
                Inclusive Rewrite
              </CardTitle>
              <CardDescription>Your job description has been rewritten to be more inclusive.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-6 bg-muted/30 rounded-lg border-2 border-success/20">
                <p className="text-base leading-relaxed whitespace-pre-wrap">{rewrittenText}</p>
              </div>
              <Button
                onClick={handleCopy}
                variant="outline"
                className="w-full sm:w-auto h-11 font-semibold hover:bg-success/10 hover:text-success hover:border-success transition-all bg-transparent"
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy to Clipboard
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
