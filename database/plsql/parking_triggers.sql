
CREATE OR REPLACE TRIGGER trg_entry_log_set_occupied
AFTER INSERT ON entry_log
FOR EACH ROW
WHEN (NEW.status = 'Active')
BEGIN
    UPDATE parking_slot
    SET status = 'Occupied',
        last_status_update = SYSDATE
    WHERE slot_id = NEW.slot_id;
EXCEPTION
    WHEN OTHERS THEN
        -- In a real Oracle setup you'd log this error to an audit table.
        RAISE_APPLICATION_ERROR(-20100, 'trg_entry_log_set_occupied failed: ' || SQLERRM);
END;
/

CREATE OR REPLACE TRIGGER trg_entry_log_set_available
AFTER UPDATE OF status ON entry_log
FOR EACH ROW
WHEN (NEW.status = 'Completed')
BEGIN
    -- When an entry log is completed, free the parking slot.
    UPDATE parking_slot
    SET status = 'Available',
        reserved_from = NULL,
        reserved_to = NULL,
        reserved_by_user_id = NULL,
        reservation_vehicle_number = NULL,
        last_status_update = SYSDATE
    WHERE slot_id = NEW.slot_id;
EXCEPTION
    WHEN OTHERS THEN
        RAISE_APPLICATION_ERROR(-20101, 'trg_entry_log_set_available failed: ' || SQLERRM);
END;
/

