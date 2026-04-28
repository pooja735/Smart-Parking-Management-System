-- PL/SQL stored procedures for Review 2 presentation (Oracle-style)
--
-- Note:
-- Your app runtime uses MySQL, but these scripts demonstrate the required
-- PL/SQL features: procedures + exceptional handling.

CREATE OR REPLACE PROCEDURE reserve_parking_slot (
    p_slot_id         IN  parking_slot.slot_id%TYPE,
    p_user_id         IN  user.user_id%TYPE,
    p_vehicle_number  IN  entry_log.vehicle_number%TYPE,
    p_reserved_from   IN  DATE DEFAULT SYSDATE
) AS
    v_status      parking_slot.status%TYPE;
    v_reserved_to DATE;
    e_slot_unavailable EXCEPTION;
BEGIN
    -- Lock row so concurrent reservations can't take the same slot.
    SELECT status
    INTO v_status
    FROM parking_slot
    WHERE slot_id = p_slot_id
    FOR UPDATE;

    IF v_status <> 'Available' THEN
        RAISE e_slot_unavailable;
    END IF;

    v_reserved_to := p_reserved_from + (15/1440); -- 15 minutes

    UPDATE parking_slot
    SET status = 'Reserved',
        reserved_from = p_reserved_from,
        reserved_to = v_reserved_to,
        reserved_by_user_id = p_user_id,
        reservation_vehicle_number = p_vehicle_number,
        last_status_update = SYSDATE
    WHERE slot_id = p_slot_id;

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20002, 'Slot not found (slot_id=' || p_slot_id || ')');
    WHEN e_slot_unavailable THEN
        RAISE_APPLICATION_ERROR(-20003, 'Slot not available for reservation (slot_id=' || p_slot_id || ')');
    WHEN OTHERS THEN
        RAISE_APPLICATION_ERROR(-20001, 'Unexpected error in reserve_parking_slot: ' || SQLERRM);
END reserve_parking_slot;
/

