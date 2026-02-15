import { useState, useCallback, useEffect, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, Image as ImageIcon, ArrowLeft, X, ZoomIn, ZoomOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";

export default function UltrasoundAnalysis() {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [results, setResults] = useState<any>(null);
  const [showResults, setShowResults] = useState(false);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.bmp', '.tiff']
    },
    multiple: false,
    maxSize: 10485760, // 10MB
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('ultrasound', file);
      
      const token = localStorage.getItem("pcos_token");
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const response = await fetch('/api/ultrasound/analyze', {
        method: 'POST',
        body: formData,
        headers,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to analyze ultrasound image');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setResults(data);
      setShowResults(true);
      queryClient.invalidateQueries({ queryKey: ["/api/assessments/recent"] });
      toast({
        title: "Analysis Complete",
        description: "Your ultrasound has been analyzed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to analyze ultrasound. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (processedImageUrl) {
      URL.revokeObjectURL(processedImageUrl);
      setProcessedImageUrl(null);
    }
  };

  // Detect follicles from image and draw on canvas
  useEffect(() => {
    if (results && previewUrl && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        // Set canvas size to match image
        canvas.width = img.width;
        canvas.height = img.height;

        // Draw the original image
        ctx.drawImage(img, 0, 0);

        // Get image data for analysis
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const follicles = detectFolliclesFromImage(imageData);

        // Redraw original image
        ctx.drawImage(img, 0, 0);

        // Draw detected follicles
        follicles.forEach((follicle: any) => {
          const [x, y] = follicle.center;
          const radius = follicle.radius;

          // Draw yellow circle
          ctx.strokeStyle = '#FFD700'; // Gold/Yellow
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 2 * Math.PI);
          ctx.stroke();

          // Draw red dot at center
          ctx.fillStyle = '#FF0000'; // Red
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, 2 * Math.PI);
          ctx.fill();
        });

        // Convert canvas to blob and create URL
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            setProcessedImageUrl(url);
          }
        });
      };
      img.src = previewUrl;
    }
  }, [results, previewUrl]);

  // Advanced follicle detection with noise removal and region filtering
  const detectFolliclesFromImage = (imageData: ImageData): any[] => {
    const { data, width, height } = imageData;
    
    // Step 1: Define the trapezium ROI (Region of Interest) - central ovary region
    // Trapezium approximation: central 70% width, middle 60% height
    const roiLeft = Math.floor(width * 0.15);
    const roiRight = Math.floor(width * 0.85);
    const roiTop = Math.floor(height * 0.20);
    const roiBottom = Math.floor(height * 0.80);
    
    // Step 2: Apply morphological operations and noise filtering
    const binaryMap = createBinaryMap(imageData, roiLeft, roiRight, roiTop, roiBottom);
    const filteredMap = applyMorphologicalFiltering(binaryMap, width, height);
    
    // Step 3: Detect large dark circular regions only
    const follicles: any[] = [];
    const gridSize = 12;
    const minRadius = 10; // Increased to ignore small noise
    const maxRadius = 35;
    const minArea = Math.PI * minRadius * minRadius; // Minimum area to be considered

    for (let y = roiTop + maxRadius; y < roiBottom - maxRadius; y += gridSize) {
      for (let x = roiLeft + maxRadius; x < roiRight - maxRadius; x += gridSize) {
        // Check if this point is in a dark region on the filtered map
        if (filteredMap[y * width + x]) {
          const follicle = analyzeCircularRegion(imageData, x, y, minRadius, maxRadius, roiLeft, roiRight, roiTop, roiBottom);
          
          if (follicle && follicle.radius >= minRadius) {
            // Calculate area to filter by size
            const area = Math.PI * follicle.radius * follicle.radius;
            
            if (area >= minArea) {
              // Check if we already have a follicle nearby (avoid duplicates)
              const tooClose = follicles.some(f => {
                const dx = f.center[0] - follicle.center[0];
                const dy = f.center[1] - follicle.center[1];
                return Math.sqrt(dx * dx + dy * dy) < (f.radius + follicle.radius) * 0.7;
              });

              if (!tooClose) {
                follicles.push(follicle);
              }
            }
          }
        }
      }
    }

    return follicles;
  };

  // Create binary map with adaptive thresholding
  const createBinaryMap = (
    imageData: ImageData,
    roiLeft: number,
    roiRight: number,
    roiTop: number,
    roiBottom: number
  ): boolean[] => {
    const { data, width, height } = imageData;
    const binaryMap = new Array(width * height).fill(false);
    
    // Calculate adaptive threshold based on ROI statistics
    let sumBrightness = 0;
    let count = 0;
    
    for (let y = roiTop; y < roiBottom; y++) {
      for (let x = roiLeft; x < roiRight; x++) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        sumBrightness += brightness;
        count++;
      }
    }
    
    const avgBrightness = sumBrightness / count;
    const threshold = avgBrightness * 0.55; // Adaptive threshold (55% of average)
    
    // Create binary map
    for (let y = roiTop; y < roiBottom; y++) {
      for (let x = roiLeft; x < roiRight; x++) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (brightness < threshold) {
          binaryMap[y * width + x] = true;
        }
      }
    }
    
    return binaryMap;
  };

  // Apply morphological filtering to remove noise
  const applyMorphologicalFiltering = (
    binaryMap: boolean[],
    width: number,
    height: number
  ): boolean[] => {
    const filtered = [...binaryMap];
    const kernelSize = 3; // 3x3 kernel for erosion/dilation
    
    // Erosion: Remove small noise
    const eroded = new Array(width * height).fill(false);
    for (let y = kernelSize; y < height - kernelSize; y++) {
      for (let x = kernelSize; x < width - kernelSize; x++) {
        let allDark = true;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            if (!binaryMap[(y + ky) * width + (x + kx)]) {
              allDark = false;
              break;
            }
          }
          if (!allDark) break;
        }
        eroded[y * width + x] = allDark;
      }
    }
    
    // Dilation: Restore larger structures
    const dilated = new Array(width * height).fill(false);
    for (let y = kernelSize; y < height - kernelSize; y++) {
      for (let x = kernelSize; x < width - kernelSize; x++) {
        let anyDark = false;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            if (eroded[(y + ky) * width + (x + kx)]) {
              anyDark = true;
              break;
            }
          }
          if (anyDark) break;
        }
        dilated[y * width + x] = anyDark;
      }
    }
    
    return dilated;
  };

  const analyzeCircularRegion = (
    imageData: ImageData,
    cx: number,
    cy: number,
    minR: number,
    maxR: number,
    roiLeft: number,
    roiRight: number,
    roiTop: number,
    roiBottom: number
  ): any | null => {
    const { data, width, height } = imageData;
    let bestRadius = 0;
    let bestScore = 0;
    
    // Try different radii to find the best circular dark region
    for (let r = minR; r <= maxR; r += 2) {
      let darkCount = 0;
      let brightCount = 0;
      let totalDarkness = 0;
      const samples = 32; // More samples for better accuracy
      let inBoundsCount = 0;

      // Check points around the perimeter
      for (let i = 0; i < samples; i++) {
        const angle = (2 * Math.PI * i) / samples;
        const x = Math.round(cx + r * Math.cos(angle));
        const y = Math.round(cy + r * Math.sin(angle));

        // Only consider points within ROI
        if (x >= roiLeft && x < roiRight && y >= roiTop && y < roiBottom) {
          inBoundsCount++;
          const idx = (y * width + x) * 4;
          const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
          
          if (brightness < 75) {
            darkCount++;
            totalDarkness += (75 - brightness);
          } else {
            brightCount++;
          }
        }
      }

      // Require most of the circle to be in bounds
      if (inBoundsCount < samples * 0.8) {
        continue;
      }

      // Calculate how "circular" and "dark" this region is
      const circularScore = darkCount / inBoundsCount;
      
      // Stricter criteria: at least 70% of perimeter must be dark for large follicles
      if (circularScore > 0.70 && darkCount > 0) {
        const avgDarkness = totalDarkness / darkCount;
        const score = circularScore * avgDarkness;
        
        if (score > bestScore) {
          bestScore = score;
          bestRadius = r;
        }
      }
      
      // If we found a good circle and now it's getting brighter, stop
      if (bestRadius > 0 && brightCount > darkCount * 1.5) {
        break;
      }
    }

    // Higher threshold to filter noise - only detect strong circular patterns
    if (bestRadius >= minR && bestScore > 25) {
      return {
        center: [cx, cy],
        radius: bestRadius,
        darkness: bestScore,
        method: 'advanced_segmentation'
      };
    }

    return null;
  };

  if (showResults && results) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <Button
            variant="ghost"
            className="mb-6"
            onClick={() => {
              setShowResults(false);
              handleClearFile();
            }}
            data-testid="button-back-to-upload"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Upload Another Image
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Classification Results */}
            <Card className="border-2">
              <CardHeader className="text-center pb-6">
                <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${
                  results.hasPcos ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'
                }`}>
                  <ImageIcon className={`w-10 h-10 ${
                    results.hasPcos ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`} />
                </div>
                <CardTitle className="text-3xl font-heading mb-2">
                  {results.hasPcos ? 'PCOS Detected' : 'No PCOS Detected'}
                </CardTitle>
                <CardDescription className="text-base">
                  Based on ultrasound analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-muted/50 p-6 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Probability of PCOS</span>
                    <span className="text-2xl font-bold">{(results.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-background rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        results.confidence >= 0.7 ? 'bg-amber-500' : results.confidence >= 0.5 ? 'bg-yellow-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${results.confidence * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {results.confidence >= 0.7 ? 'High probability - Clinical evaluation recommended' : 
                     results.confidence >= 0.5 ? 'Moderate probability - Further testing advised' : 
                     'Low probability - Regular monitoring recommended'}
                  </p>
                </div>

                <div className="p-4 bg-card border rounded-lg">
                  <div className="text-2xl font-bold mb-1">{results.follicleCount || 0}</div>
                  <div className="text-sm text-muted-foreground">Follicles Detected</div>
                </div>

                {results.follicles && results.follicles.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Follicle Details</h3>
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {results.follicles.map((follicle: any, idx: number) => (
                        <div key={idx} className="p-3 bg-muted/30 rounded border text-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">Follicle #{idx + 1}</span>
                            <span className="text-xs text-muted-foreground">{follicle.method}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                            <div>
                              <span className="text-muted-foreground">Diameter:</span>{' '}
                              <span className="font-medium">{(follicle.radius * 2).toFixed(1)}px</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Darkness:</span>{' '}
                              <span className="font-medium">{follicle.darkness.toFixed(1)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-xs text-muted-foreground p-4 bg-muted/30 rounded">
                  <strong>Note:</strong> This analysis is for screening purposes only. Consult a healthcare provider for proper diagnosis.
                </div>
              </CardContent>
            </Card>

            {/* Image Comparison */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl font-heading">Original Image</CardTitle>
                  <CardDescription>Uploaded ultrasound scan</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative bg-muted rounded-lg overflow-hidden aspect-video flex items-center justify-center">
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Original ultrasound"
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-xl font-heading">Processed Image</CardTitle>
                  <CardDescription>With follicle detection overlay (yellow circles, red dots)</CardDescription>
                </CardHeader>
                <CardContent>
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div className="relative bg-muted rounded-lg overflow-hidden aspect-video flex items-center justify-center">
                    {processedImageUrl ? (
                      <img
                        src={processedImageUrl}
                        alt="Processed ultrasound with follicle detection"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <div className="text-center p-8">
                        <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Processed image will appear here</p>
                      </div>
                    )}
                  </div>
                  {results.follicleCount > 0 && (
                    <div className="mt-4 p-3 bg-primary/10 rounded-lg text-sm">
                      <p className="text-primary font-medium">
                        Yellow circles indicate detected follicles. Red dots mark the center of each follicle.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex gap-4 justify-center">
            <Link href="/chat">
              <Button size="lg" data-testid="button-get-guidance">Get Lifestyle Guidance</Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline" data-testid="button-back-dashboard">Back to Dashboard</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="mb-4" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-4xl font-bold font-heading mb-2">Ultrasound Analysis</h1>
          <p className="text-muted-foreground">
            Upload an ovarian ultrasound image for AI-powered PCOS detection and follicle analysis.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-heading">Upload Ultrasound Image</CardTitle>
            <CardDescription>
              Accepted formats: PNG, JPG, JPEG, BMP, TIFF (max 10MB)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!selectedFile ? (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/50'
                }`}
                data-testid="dropzone-upload"
              >
                <input {...getInputProps()} />
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-primary" />
                </div>
                {isDragActive ? (
                  <p className="text-lg font-medium mb-2">Drop the image here</p>
                ) : (
                  <>
                    <p className="text-lg font-medium mb-2">Drag & drop an ultrasound image here</p>
                    <p className="text-sm text-muted-foreground mb-4">or click to browse files</p>
                  </>
                )}
                <Button variant="outline" type="button" data-testid="button-browse">
                  Browse Files
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative bg-muted rounded-lg overflow-hidden">
                  <div className="aspect-video flex items-center justify-center p-4">
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 bg-background/80 hover:bg-background"
                    onClick={handleClearFile}
                    data-testid="button-remove-image"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded flex items-center justify-center">
                      <ImageIcon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFile}
                    data-testid="button-clear-file"
                  >
                    Remove
                  </Button>
                </div>

                <div className="flex gap-4">
                  <Button
                    size="lg"
                    className="flex-1"
                    onClick={handleUpload}
                    disabled={uploadMutation.isPending}
                    data-testid="button-analyze-ultrasound"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4 mr-2" />
                        Analyze Ultrasound
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="p-6 bg-muted/30 rounded-lg border-l-4 border-primary space-y-2">
              <h3 className="font-semibold text-sm">Image Guidelines</h3>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Upload a clear ovarian ultrasound image</li>
                <li>Ensure the image shows the ovary with visible follicles</li>
                <li>Higher quality images provide more accurate results</li>
                <li>Remove any patient identifying information before upload</li>
              </ul>
            </div>

            <div className="text-xs text-muted-foreground p-4 bg-muted/30 rounded">
              <strong>Privacy Notice:</strong> Uploaded images are processed securely and are not stored permanently.
              All analyses are performed in compliance with medical data privacy standards.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
