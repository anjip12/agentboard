// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title AgentBoard — opt-in board for Binance Agent ID holders
/// @notice Holders of a Binance Agent ID (the SPACE ID ".ai" ERC-721 on BNB Chain)
///         can opt in by registering a public profile (display name, skill/role,
///         link) and can endorse other registered holders. Endorsement scores are
///         stored on-chain and can be read by any other contract, making the
///         board a composable reputation primitive for the Agent ID ecosystem.
/// @dev Owner permissions: NONE. This contract has no owner, no admin, no fees,
///      no payable functions, no token custody, no pause, no upgrade path and no
///      function that can move user assets. The Agent ID registry address is
///      immutable. Registration is strictly opt-in: only holders who register
///      themselves ever appear on the board; the contract never resolves or
///      exposes the wallet behind an Agent ID name that did not opt in.

interface IAgentIdRegistry {
    function balanceOf(address owner) external view returns (uint256);
}

contract AgentBoard {
    /// @notice Official SPACE ID Agent ID contract on BNB Chain (ERC-721, non-transferable).
    IAgentIdRegistry public constant AGENT_ID =
        IAgentIdRegistry(0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F);

    struct Profile {
        string name;        // display name / Agent ID handle, max 64 bytes
        string skill;       // skill or role offered, max 64 bytes
        string link;        // public link (site / profile), max 200 bytes
        uint64 registeredAt;
        uint32 endorsements;
        bool registered;
    }

    mapping(address => Profile) private _profiles;
    mapping(address => mapping(address => bool)) private _endorsed; // endorser => target => done
    address[] private _members;

    event Registered(address indexed member, string name, string skill);
    event ProfileUpdated(address indexed member, string name, string skill);
    event Endorsed(address indexed endorser, address indexed target, uint32 newCount);

    error NotAgentIdHolder();
    error NotRegistered(address who);
    error AlreadyRegistered();
    error CannotEndorseSelf();
    error AlreadyEndorsed();
    error EmptyField();
    error FieldTooLong();

    modifier onlyHolder() {
        if (AGENT_ID.balanceOf(msg.sender) == 0) revert NotAgentIdHolder();
        _;
    }

    function _checkLen(string calldata s, uint256 max) internal pure {
        if (bytes(s).length == 0) revert EmptyField();
        if (bytes(s).length > max) revert FieldTooLong();
    }

    /// @notice Opt in to the board. Caller must hold an Agent ID. One profile per address.
    function register(string calldata name, string calldata skill, string calldata link) external onlyHolder {
        if (_profiles[msg.sender].registered) revert AlreadyRegistered();
        _checkLen(name, 64);
        _checkLen(skill, 64);
        if (bytes(link).length > 200) revert FieldTooLong();
        _profiles[msg.sender] = Profile({
            name: name,
            skill: skill,
            link: link,
            registeredAt: uint64(block.timestamp),
            endorsements: 0,
            registered: true
        });
        _members.push(msg.sender);
        emit Registered(msg.sender, name, skill);
    }

    /// @notice Update your own profile fields. Caller must hold an Agent ID and be registered.
    function updateProfile(string calldata name, string calldata skill, string calldata link) external onlyHolder {
        if (!_profiles[msg.sender].registered) revert NotRegistered(msg.sender);
        _checkLen(name, 64);
        _checkLen(skill, 64);
        if (bytes(link).length > 200) revert FieldTooLong();
        Profile storage p = _profiles[msg.sender];
        p.name = name;
        p.skill = skill;
        p.link = link;
        emit ProfileUpdated(msg.sender, name, skill);
    }

    /// @notice Endorse a registered holder. Caller must hold an Agent ID.
    ///         One endorsement per (endorser, target) pair; no self-endorsement.
    function endorse(address target) external onlyHolder {
        if (target == msg.sender) revert CannotEndorseSelf();
        if (!_profiles[target].registered) revert NotRegistered(target);
        if (_endorsed[msg.sender][target]) revert AlreadyEndorsed();
        _endorsed[msg.sender][target] = true;
        uint32 n = ++_profiles[target].endorsements;
        emit Endorsed(msg.sender, target, n);
    }

    // ---------- Views (free, callable by anyone / any contract) ----------

    function isHolder(address who) external view returns (bool) {
        return AGENT_ID.balanceOf(who) > 0;
    }

    function isRegistered(address who) external view returns (bool) {
        return _profiles[who].registered;
    }

    function hasEndorsed(address endorser, address target) external view returns (bool) {
        return _endorsed[endorser][target];
    }

    function endorsementCount(address who) external view returns (uint32) {
        return _profiles[who].endorsements;
    }

    function getProfile(address who) external view returns (Profile memory) {
        return _profiles[who];
    }

    function totalMembers() external view returns (uint256) {
        return _members.length;
    }

    function memberAt(uint256 index) external view returns (address) {
        return _members[index];
    }

    function getMembers(uint256 offset, uint256 limit) external view returns (address[] memory out) {
        uint256 total = _members.length;
        if (offset >= total) return new address[](0);
        uint256 end = offset + limit;
        if (end > total) end = total;
        out = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            out[i - offset] = _members[i];
        }
    }
}
