<?php
/**
 * API Stats - Dashboard statistics
 */
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_response('Method not allowed', 405);
}

$db = get_db();

// Total videos
$total_videos = $db->query("SELECT COUNT(*) as c FROM videos")->fetch()['c'];

// Videos by status
$by_status = $db->query("
    SELECT status, COUNT(*) as count
    FROM videos
    GROUP BY status
")->fetchAll();

// Total detections
$total_detections = $db->query("SELECT COUNT(*) as c FROM detections")->fetch()['c'];

// Detections by type
$by_type = $db->query("
    SELECT damage_type, COUNT(*) as count
    FROM detections
    GROUP BY damage_type
    ORDER BY count DESC
")->fetchAll();

// Detections by severity
$by_severity = $db->query("
    SELECT severity, COUNT(*) as count
    FROM detections
    WHERE severity IS NOT NULL
    GROUP BY severity
    ORDER BY FIELD(severity, 'ringan', 'sedang', 'berat')
")->fetchAll();

// Recent videos
$recent = $db->query("
    SELECT v.id, v.original_name, v.status, v.uploaded_at,
           COALESCE(s.total_retak, 0) + COALESCE(s.total_lubang, 0) + COALESCE(s.total_tidak_rata, 0) as total_damage
    FROM videos v
    LEFT JOIN detection_summary s ON s.video_id = v.id
    ORDER BY v.uploaded_at DESC
    LIMIT 10
")->fetchAll();

// Average confidence
$avg_confidence = $db->query("
    SELECT COALESCE(AVG(confidence), 0) as avg_conf
    FROM detections
    WHERE damage_type != 'normal' AND damage_type != 'tidak_teridentifikasi'
")->fetch()['avg_conf'];

// Damage trend (last 30 days)
$trend = $db->query("
    SELECT DATE(d.created_at) as date, d.damage_type, COUNT(*) as count
    FROM detections d
    WHERE d.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(d.created_at), d.damage_type
    ORDER BY date ASC
")->fetchAll();

success_response([
    'stats' => [
        'total_videos' => (int) $total_videos,
        'total_detections' => (int) $total_detections,
        'avg_confidence' => round((float) $avg_confidence, 3),
        'videos_by_status' => $by_status,
        'detections_by_type' => $by_type,
        'detections_by_severity' => $by_severity,
    ],
    'recent_videos' => $recent,
    'trend_30_days' => $trend,
]);
