'use client';

import { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

interface PoseDetectorProps {
    onPoseDetected: (pose: 'O' | 'X' | null) => void;
    active: boolean;
}

export default function PoseDetector({ onPoseDetected, active }: PoseDetectorProps) {
    const webcamRef = useRef<Webcam>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [modelLoaded, setModelLoaded] = useState(false);
    const requestRef = useRef<number>(null);
    const landmarkerRef = useRef<PoseLandmarker | null>(null);

    useEffect(() => {
        const initPose = async () => {
            try {
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
                );

                const landmarker = await PoseLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numPoses: 1
                });

                landmarkerRef.current = landmarker;
                setModelLoaded(true);

                const animate = () => {
                    if (webcamRef.current && webcamRef.current.video && webcamRef.current.video.readyState === 4 && landmarkerRef.current) {
                        const startTimeMs = performance.now();
                        const results = landmarkerRef.current.detectForVideo(webcamRef.current.video, startTimeMs);

                        // Results processing
                        if (results.landmarks && results.landmarks.length > 0) {
                            const landmarks = results.landmarks[0];

                            // Landmarks mapping in Tasks-Vision (same indices as legacy)
                            // 11: Left Shoulder, 12: Right Shoulder
                            // 15: Left Wrist, 16: Right Wrist
                            const leftWrists = landmarks[15];
                            const rightWrists = landmarks[16];
                            const leftShoulder = landmarks[11];
                            const rightShoulder = landmarks[12];

                            if (active) {
                                // 'O' Detection: Hands above head and close
                                const handsAboveHead = leftWrists.y < leftShoulder.y && rightWrists.y < rightShoulder.y;
                                const wristsClose = Math.abs(leftWrists.x - rightWrists.x) < 0.3;

                                // 'X' Detection: Hands crossed near chest
                                const handsNearChest = leftWrists.y > leftShoulder.y && rightWrists.y > rightShoulder.y;
                                const isCrossed = Math.abs(leftWrists.x - rightWrists.x) < 0.15 && handsNearChest;

                                if (handsAboveHead && wristsClose) {
                                    onPoseDetected('O');
                                } else if (isCrossed) {
                                    onPoseDetected('X');
                                } else {
                                    onPoseDetected(null);
                                }
                            }

                            // Optional Canvas Drawing
                            const canvasCtx = canvasRef.current?.getContext('2d');
                            if (canvasRef.current && canvasCtx) {
                                canvasCtx.save();
                                canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                                // If you want to draw landmarks, you can do it here
                                canvasCtx.restore();
                            }
                        }
                    }
                    requestRef.current = requestAnimationFrame(animate);
                };

                requestRef.current = requestAnimationFrame(animate);
            } catch (error) {
                console.error("Initialization failed:", error);
            }
        };

        if (!landmarkerRef.current) {
            initPose();
        }

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
            if (landmarkerRef.current) {
                landmarkerRef.current.close();
                landmarkerRef.current = null;
            }
        };
    }, [active, onPoseDetected]);

    return (
        <div className="relative w-full aspect-video rounded-3xl overflow-hidden bg-black">
            {!modelLoaded && (
                <div className="absolute inset-0 flex items-center justify-center text-white z-20 bg-black/50 backdrop-blur-sm">
                    AI 모델을 불러오는 중...
                </div>
            )}
            <Webcam
                ref={webcamRef}
                className="w-full h-full object-cover transform -scale-x-100"
                playsInline
                audio={false}
            />
            <canvas
                ref={canvasRef}
                width={640}
                height={480}
                className="absolute top-0 left-0 w-full h-full pointer-events-none transform -scale-x-100"
            />
        </div>
    );
}
