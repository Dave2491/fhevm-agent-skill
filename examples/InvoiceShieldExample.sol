// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@fhevm/solidity/lib/FHE.sol";

contract InvoiceShieldExample {
    euint32 private encryptedAmount;
    euint32 private encryptedRiskScore;
    euint32 private encryptedTermDays;

    ebool private isApproved;

    function submitInvoice(
        externalEuint32 inputAmount,
        externalEuint32 inputRiskScore,
        externalEuint32 inputTermDays,
        bytes calldata inputProof
    ) external {
        euint32 encAmt =
            FHE.fromExternal(inputAmount, inputProof);

        euint32 encRisk =
            FHE.fromExternal(inputRiskScore, inputProof);

        euint32 encTerm =
            FHE.fromExternal(inputTermDays, inputProof);

        encryptedAmount = encAmt;
        encryptedRiskScore = encRisk;
        encryptedTermDays = encTerm;

        ebool amountOk =
            FHE.le(encAmt, FHE.asEuint32(5000));

        ebool riskOk =
            FHE.ge(encRisk, FHE.asEuint32(70));

        ebool termOk =
            FHE.le(encTerm, FHE.asEuint32(90));

        isApproved =
            FHE.and(
                FHE.and(amountOk, riskOk),
                termOk
            );

        FHE.allowThis(encryptedAmount);
        FHE.allowThis(encryptedRiskScore);
        FHE.allowThis(encryptedTermDays);
        FHE.allowThis(isApproved);
    }

    function getApproval()
        external
        view
        returns (ebool)
    {
        return isApproved;
    }
}