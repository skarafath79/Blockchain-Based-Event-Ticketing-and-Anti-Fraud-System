// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title EventTicketing
 * @notice Blockchain-based event ticketing and anti-fraud verification contract.
 * @dev Enforces event capacity limits, unique ticket registration, one-time check-in,
 *      and organizer/admin authorization on-chain.
 */
contract EventTicketing {
    address public owner;

    struct Event {
        uint256 eventId;
        address organizer;
        string name;
        uint256 capacity;
        uint256 ticketPrice;
        uint256 ticketsSold;
        bool active;
    }

    struct Ticket {
        string ticketId;
        uint256 eventId;
        address owner;
        bytes32 ticketHash;
        bool isValid;
        bool isUsed;
        uint256 registeredAt;
        uint256 checkedInAt;
    }

    uint256 public nextEventId = 1;

    mapping(uint256 => Event) private events;
    mapping(string => Ticket) private tickets;
    mapping(string => bool) private ticketExists;
    mapping(address => bool) public authorizedStaff;

    event EventCreated(
        uint256 indexed eventId,
        address indexed organizer,
        string name,
        uint256 capacity,
        uint256 ticketPrice
    );

    event EventStatusUpdated(uint256 indexed eventId, bool active);

    event TicketRegistered(
        string indexed ticketIdIndex,
        string ticketId,
        uint256 indexed eventId,
        address indexed owner,
        bytes32 ticketHash
    );

    event TicketCheckedIn(
        string indexed ticketIdIndex,
        string ticketId,
        uint256 indexed eventId,
        address indexed checkedInBy,
        uint256 checkedInAt
    );

    event TicketCancelled(
        string indexed ticketIdIndex,
        string ticketId,
        uint256 indexed eventId
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only contract owner allowed");
        _;
    }

    modifier onlyOrganizerOrOwner(uint256 _eventId) {
        require(events[_eventId].eventId != 0, "Event does not exist");
        require(
            msg.sender == events[_eventId].organizer || msg.sender == owner,
            "Unauthorized event modification"
        );
        _;
    }

    modifier onlyStaffOrOwner(uint256 _eventId) {
        require(events[_eventId].eventId != 0, "Event does not exist");
        require(
            msg.sender == owner ||
                msg.sender == events[_eventId].organizer ||
                authorizedStaff[msg.sender],
            "Unauthorized gate staff"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedStaff[msg.sender] = true;
    }

    function setStaffAuthorization(address _staff, bool _authorized) external onlyOwner {
        require(_staff != address(0), "Invalid staff address");
        authorizedStaff[_staff] = _authorized;
    }

    function createEvent(
        string memory _name,
        uint256 _capacity,
        uint256 _ticketPrice
    ) external returns (uint256) {
        require(bytes(_name).length > 0, "Event name required");
        require(_capacity > 0, "Capacity must be greater than zero");

        uint256 eventId = nextEventId;
        nextEventId++;

        events[eventId] = Event({
            eventId: eventId,
            organizer: msg.sender,
            name: _name,
            capacity: _capacity,
            ticketPrice: _ticketPrice,
            ticketsSold: 0,
            active: true
        });

        emit EventCreated(eventId, msg.sender, _name, _capacity, _ticketPrice);
        return eventId;
    }

    function setEventStatus(uint256 _eventId, bool _active)
        external
        onlyOrganizerOrOwner(_eventId)
    {
        events[_eventId].active = _active;
        emit EventStatusUpdated(_eventId, _active);
    }

    function registerTicket(
        string memory _ticketId,
        uint256 _eventId,
        address _ticketOwner,
        bytes32 _ticketHash
    ) external onlyStaffOrOwner(_eventId) {
        require(bytes(_ticketId).length > 0, "Invalid ticketId");
        require(_ticketOwner != address(0), "Invalid ticket owner");
        require(_ticketHash != bytes32(0), "Invalid ticket hash");
        require(!ticketExists[_ticketId], "Duplicate ticket registration");

        Event storage evt = events[_eventId];
        require(evt.active, "Event is not active");
        require(evt.ticketsSold < evt.capacity, "Event capacity exceeded");

        evt.ticketsSold += 1;
        ticketExists[_ticketId] = true;

        tickets[_ticketId] = Ticket({
            ticketId: _ticketId,
            eventId: _eventId,
            owner: _ticketOwner,
            ticketHash: _ticketHash,
            isValid: true,
            isUsed: false,
            registeredAt: block.timestamp,
            checkedInAt: 0
        });

        emit TicketRegistered(_ticketId, _ticketId, _eventId, _ticketOwner, _ticketHash);
    }

    function verifyTicket(string memory _ticketId, bytes32 _expectedHash)
        external
        view
        returns (
            bool exists,
            bool isValid,
            bool isUsed,
            bool hashMatches,
            uint256 eventId,
            address ticketOwner
        )
    {
        if (!ticketExists[_ticketId]) {
            return (false, false, false, false, 0, address(0));
        }

        Ticket memory t = tickets[_ticketId];
        return (
            true,
            t.isValid,
            t.isUsed,
            t.ticketHash == _expectedHash,
            t.eventId,
            t.owner
        );
    }

    function checkInTicket(string memory _ticketId) external {
        require(ticketExists[_ticketId], "Ticket does not exist");
        Ticket storage t = tickets[_ticketId];
        require(
            msg.sender == owner ||
                msg.sender == events[t.eventId].organizer ||
                authorizedStaff[msg.sender],
            "Unauthorized check-in caller"
        );
        require(events[t.eventId].active, "Event is not active");
        require(t.isValid, "Ticket is cancelled or invalid");
        require(!t.isUsed, "Ticket already used (duplicate entry)");

        t.isUsed = true;
        t.checkedInAt = block.timestamp;

        emit TicketCheckedIn(_ticketId, _ticketId, t.eventId, msg.sender, block.timestamp);
    }

    function cancelTicket(string memory _ticketId) external {
        require(ticketExists[_ticketId], "Ticket does not exist");
        Ticket storage t = tickets[_ticketId];
        require(
            msg.sender == owner ||
                msg.sender == events[t.eventId].organizer ||
                msg.sender == t.owner,
            "Unauthorized ticket cancellation"
        );
        require(t.isValid, "Ticket already cancelled");
        require(!t.isUsed, "Cannot cancel already checked-in ticket");

        t.isValid = false;
        if (events[t.eventId].ticketsSold > 0) {
            events[t.eventId].ticketsSold -= 1;
        }

        emit TicketCancelled(_ticketId, _ticketId, t.eventId);
    }

    function getEventDetails(uint256 _eventId)
        external
        view
        returns (
            uint256 eventId,
            address organizer,
            string memory name,
            uint256 capacity,
            uint256 ticketPrice,
            uint256 ticketsSold,
            bool active
        )
    {
        require(events[_eventId].eventId != 0, "Event does not exist");
        Event memory e = events[_eventId];
        return (
            e.eventId,
            e.organizer,
            e.name,
            e.capacity,
            e.ticketPrice,
            e.ticketsSold,
            e.active
        );
    }

    function getTicketDetails(string memory _ticketId)
        external
        view
        returns (
            string memory ticketId,
            uint256 eventId,
            address ticketOwner,
            bytes32 ticketHash,
            bool isValid,
            bool isUsed,
            uint256 registeredAt,
            uint256 checkedInAt
        )
    {
        require(ticketExists[_ticketId], "Ticket does not exist");
        Ticket memory t = tickets[_ticketId];
        return (
            t.ticketId,
            t.eventId,
            t.owner,
            t.ticketHash,
            t.isValid,
            t.isUsed,
            t.registeredAt,
            t.checkedInAt
        );
    }
}
