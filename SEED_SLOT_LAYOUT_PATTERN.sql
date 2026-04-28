USE smart_parking_db;

-- Creates BookMyShow-style lane pattern per floor:
-- 2 slots + aisle + 2 slots + main lane + 5 slots = 9 slots
-- Slot labels become: <floor>-A1, <floor>-A2, <floor>-B1, <floor>-B2, <floor>-C1..C5

-- Optional: clear only Available/Expired rows before reseeding (safe for active use)
DELETE FROM parking_slot
WHERE status IN ('Available', 'Expired');

INSERT IGNORE INTO parking_slot (mall_name, floor_location, slot_number, type_id, status, last_status_update)
SELECT
    m.mall_name,
    f.floor_location,
    CONCAT(f.floor_location, '-', s.slot_label) AS slot_number,
    f.type_id,
    'Available',
    NOW()
FROM (
    SELECT 'Inorbit Mall' AS mall_name
    UNION ALL SELECT 'Forum Mall'
    UNION ALL SELECT 'AMB Mall'
    UNION ALL SELECT 'Lulu Mall'
) m
CROSS JOIN (
    SELECT 'G' AS floor_location, 1 AS type_id
    UNION ALL SELECT '-1', 2
    UNION ALL SELECT '-2', 2
) f
CROSS JOIN (
    SELECT 1 AS pos, 'A1' AS slot_label
    UNION ALL SELECT 2, 'A2'
    UNION ALL SELECT 3, 'B1'
    UNION ALL SELECT 4, 'B2'
    UNION ALL SELECT 5, 'C1'
    UNION ALL SELECT 6, 'C2'
    UNION ALL SELECT 7, 'C3'
    UNION ALL SELECT 8, 'C4'
    UNION ALL SELECT 9, 'C5'
) s;

-- Check result
SELECT mall_name, floor_location, COUNT(*) AS slots_count
FROM parking_slot
GROUP BY mall_name, floor_location
ORDER BY mall_name, floor_location;

